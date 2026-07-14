"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { DailyGoalControl } from "@/components/learning/daily-goal-control";
import { SessionShell } from "@/components/learning/session-shell";
import { StartingPoint } from "@/components/placement/starting-point";
import { PriorityListeningCard } from "@/components/listening/priority-listening-card";
import type {
  AnswerFeedbackRecord,
  DailyGoalRecord,
  DailyGoalMinutes,
  SessionSummaryRecord,
  SessionTaskRecord,
  StudySessionRecord,
} from "@/lib/learning/core-types";
import type { ListeningPriorityData } from "@/lib/listening/types";

interface TodaySessionPayload {
  session: StudySessionRecord;
  tasks: SessionTaskRecord[];
  goal: DailyGoalRecord;
}

interface AnswerPayload {
  task: SessionTaskRecord;
  feedback: AnswerFeedbackRecord;
  nextTask: SessionTaskRecord | null;
  completed: boolean;
}

export function TodayFlow() {
  const [sessionData, setSessionData] = useState<TodaySessionPayload | null>(null);
  const [activeTask, setActiveTask] = useState<SessionTaskRecord | null>(null);
  const [feedback, setFeedback] = useState<AnswerFeedbackRecord | null>(null);
  const [queuedTask, setQueuedTask] = useState<SessionTaskRecord | null>(null);
  const [summary, setSummary] = useState<SessionSummaryRecord | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsStartingPoint, setNeedsStartingPoint] = useState(false);
  const [priorityListening, setPriorityListening] =
    useState<ListeningPriorityData | null>(null);

  const loadSession = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const pathResponse = await fetch("/api/learning-path", {
        cache: "no-store",
      });
      const pathResult = (await pathResponse.json()) as {
        preference?: unknown;
        error?: string;
      };
      if (!pathResponse.ok) {
        throw new Error(pathResult.error ?? "学习路线暂时无法加载。");
      }
      if (!pathResult.preference) {
        setNeedsStartingPoint(true);
        setPriorityListening(null);
        setSessionData(null);
        setActiveTask(null);
        return;
      }
      setNeedsStartingPoint(false);
      // 优先材料是增强信息；即使这个请求失败，原有今日题目队列也必须继续可用。
      const [response, priorityResponse] = await Promise.all([
        fetch("/api/session/today", { cache: "no-store" }),
        fetch("/api/listening/priority", { cache: "no-store" }).catch(
          () => null,
        ),
      ]);
      const result = (await response.json()) as TodaySessionPayload & { error?: string };

      if (priorityResponse?.ok) {
        const priorityResult = (await priorityResponse.json()) as {
          priority?: ListeningPriorityData | null;
        };
        setPriorityListening(priorityResult.priority ?? null);
      } else {
        setPriorityListening(null);
      }

      if (!response.ok || !result.session) {
        throw new Error(result.error ?? "今天的学习内容暂时无法加载。");
      }

      setSessionData(result);
      setFeedback(null);
      setQueuedTask(null);

      if (result.session.status === "completed" && result.session.summary) {
        setSummary(result.session.summary);
        setActiveTask(null);
        return;
      }

      const nextTask = firstPendingQuestion(result.tasks);
      setActiveTask(nextTask);

      if (!nextTask) {
        await finishSession(result.session.id);
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "今天的学习内容暂时无法加载。");
    } finally {
      setIsLoading(false);
    }
  }, []);

  const finishSession = useCallback(async (sessionId: string) => {
    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/session/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });
      const result = (await response.json()) as {
        session?: StudySessionRecord;
        summary?: SessionSummaryRecord;
        error?: string;
      };

      if (!response.ok || !result.summary || !result.session) {
        throw new Error(result.error ?? "学习总结生成失败，请重试。");
      }

      setSessionData((current) =>
        current ? { ...current, session: result.session as StudySessionRecord } : current,
      );
      setSummary(result.summary);
      setActiveTask(null);
      setFeedback(null);
      setQueuedTask(null);
    } catch (completeError) {
      setError(completeError instanceof Error ? completeError.message : "学习总结生成失败，请重试。");
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  useEffect(() => {
    void loadSession();
  }, [loadSession]);

  const completedCount = useMemo(
    () =>
      sessionData?.tasks.filter(
        (task) => task.segment !== "summary" && task.status === "completed",
      ).length ?? 0,
    [sessionData],
  );
  const totalCount = useMemo(
    () => sessionData?.tasks.filter((task) => task.segment !== "summary").length ?? 0,
    [sessionData],
  );

  async function submitAnswer(submittedAnswer: string, responseTimeMs: number) {
    if (!sessionData || !activeTask) {
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/session/answer", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": crypto.randomUUID(),
        },
        body: JSON.stringify({
          sessionId: sessionData.session.id,
          taskId: activeTask.id,
          submittedAnswer,
          responseTimeMs,
        }),
      });
      const result = (await response.json()) as AnswerPayload & { error?: string };

      if (!response.ok || !result.task || !result.feedback) {
        throw new Error(result.error ?? "答案提交失败，请重试。");
      }

      setSessionData((current) =>
        current
          ? {
              ...current,
              tasks: current.tasks.map((task) =>
                task.id === result.task.id ? result.task : task,
              ),
            }
          : current,
      );
      setFeedback(result.feedback);
      setQueuedTask(result.nextTask?.segment === "summary" ? null : result.nextTask);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "答案提交失败，请重试。");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function continueSession() {
    if (!sessionData) {
      return;
    }

    if (queuedTask) {
      setActiveTask(queuedTask);
      setFeedback(null);
      setQueuedTask(null);
      return;
    }

    await finishSession(sessionData.session.id);
  }

  async function updateGoal(targetMinutes: DailyGoalMinutes) {
    setError(null);
    const response = await fetch("/api/session/goal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetMinutes }),
    });
    const result = (await response.json()) as DailyGoalRecord & { error?: string };

    if (!response.ok) {
      const message = result.error ?? "每日目标保存失败，请重试。";
      setError(message);
      throw new Error(message);
    }

    setSessionData((current) => (current ? { ...current, goal: result } : current));
  }

  return (
    <div className="grid gap-4">
      {needsStartingPoint ? <StartingPoint /> : null}
      {!needsStartingPoint ? (
        <>
      {priorityListening ? (
        <PriorityListeningCard priority={priorityListening} />
      ) : null}
      <DailyGoalControl
        value={sessionData?.goal.targetMinutes ?? 15}
        disabled={isLoading || isSubmitting}
        onChange={updateGoal}
      />
      <SessionShell
        session={sessionData?.session ?? null}
        task={activeTask}
        feedback={feedback}
        summary={summary}
        completedCount={completedCount}
        totalCount={totalCount}
        isLoading={isLoading}
        isSubmitting={isSubmitting}
        error={error}
        onRetryLoad={loadSession}
        onSubmitAnswer={submitAnswer}
        onContinue={continueSession}
      />
        </>
      ) : null}
    </div>
  );
}

function firstPendingQuestion(tasks: SessionTaskRecord[]): SessionTaskRecord | null {
  return (
    tasks.find((task) => task.status === "pending" && task.segment !== "summary") ?? null
  );
}
