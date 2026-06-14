# Nihongo Path N5 Pronunciation Coach Design

## Goal

Turn the existing N5 speaking items from unsupported self-reading prompts into guided pronunciation lessons. A learner should hear a complete scene sentence, understand how it is divided and pronounced, imitate it at two speeds, record a response, compare both recordings, and save an honest self-assessment.

The first release covers the three existing N5 scenes:

1. Greeting and self-introduction.
2. Asking and answering the time.
3. Family and daily routine.

## Product Decision

The pronunciation coach teaches before it tests.

Each speaking task follows this order:

1. Listen to the complete sentence at normal speed.
2. Listen at slow practice speed.
3. Read the sentence in phrase-sized chunks.
4. Inspect kana readings, meanings, pauses, pitch guidance, and beginner warnings.
5. Shadow the sentence while the current chunk is visually identified.
6. Record and replay the learner's own voice.
7. Compare the standard and learner recordings.
8. Mark the attempt as steady or needing more practice.

The first release does not assign an automatic pronunciation score. Browser speech recognition and generic voice comparison are not reliable enough to claim phonetic accuracy. The app records practice evidence and gives deterministic coaching instead.

## Coaching Content

Add a pronunciation-coach definition for every N5 speaking item.

Each definition contains:

1. `knowledgeItemId`
2. `sentence`
3. `reading`
4. `meaning`
5. `normalAudioKey`
6. `slowAudioKey`
7. Ordered phrase chunks
8. A short rhythm note
9. Beginner pronunciation warnings

Each phrase chunk contains:

1. Japanese surface text.
2. Kana reading.
3. Romaji.
4. Chinese meaning.
5. Pause behavior: `none`, `short`, or `full`.
6. Optional pronunciation note.

Example:

`はじめまして。 / わたしは りんです。 / よろしく おねがいします。`

The coach explicitly teaches that the topic particle `は` is written `は` but pronounced `わ`, and that Japanese mora timing should stay even rather than follow Chinese tones.

## Audio

Curated local MP3 files are the canonical playback source.

For every coaching scene, generate:

1. One normal-speed complete sentence.
2. One slow complete sentence.
3. One file for each phrase chunk.

Audio lives under:

`public/audio/n5/pronunciation/<knowledge-item-id>/`

The UI uses native HTML audio controls because the in-app browser may not expose `Audio` or `speechSynthesis` JavaScript APIs. Missing audio shows a clear inline error while keeping text coaching and recording available.

## User Experience

### Library topic page

Speaking items gain a visible `发音教练` action. Opening it expands an unframed coaching section directly beneath the speaking item.

The section includes:

1. Complete sentence, kana reading, and meaning.
2. Normal and slow audio players.
3. A horizontal or wrapping phrase sequence.
4. One selected phrase detail at a time.
5. Phrase audio and pronunciation note.
6. Recording controls and learner playback.
7. `读稳了` and `还要练` self-assessment controls.

### Today session

`speaking_self_rating` tasks render the same coach instead of a generic text input.

The learner cannot submit the speaking task through the normal answer field. The coach submits either:

1. `steady`
2. `needs_practice`

Both values become valid canonical answers for the speaking task. `steady` counts as correct evidence. `needs_practice` counts as an honest unsuccessful attempt and schedules a later retry through the existing session logic.

### Interaction details

1. Normal speed is the primary listen action.
2. Slow speed is labeled for practice, not presented as the target pronunciation.
3. Phrase selection uses text buttons with clear selected state.
4. Recording remains optional because microphone permission may be unavailable.
5. The learner can finish through self-assessment even when recording is unavailable.
6. Errors appear next to the audio or recording control that failed.

## Architecture

### Content

Create `lib/curriculum/pronunciation-coach.ts` as the canonical typed source for the three coaching definitions. Add validation for duplicate IDs, empty chunks, missing readings, missing audio keys, and definitions that reference non-speaking items.

### UI

Create focused components:

1. `PronunciationCoach`: complete guided flow.
2. `PhraseCoach`: selected phrase and pronunciation detail.
3. `RecordingComparison`: standard audio, recording controls, and learner playback.
4. `N5AudioPlayer`: native normal, slow, and phrase playback.

The library and session views reuse the same coach. Session-specific submission behavior is passed through callbacks rather than duplicated inside the component.

### Learning evidence

Reuse `answer_events`, `memory_states`, `mastery_states`, and session retry behavior. No new speech-scoring table is needed.

The submitted answer payload remains a string:

1. `steady`
2. `needs_practice`

The speaking template accepts both values, while evaluation maps only `steady` to correct.

## Error Handling

1. Missing coach content falls back to the existing sentence display with a clear unavailable message.
2. Missing normal or slow audio does not hide the other audio source.
3. Microphone denial preserves listening, phrase study, and self-assessment.
4. An empty recording cannot be replayed or treated as evidence.
5. Repeated self-assessment submission remains idempotent through the existing session answer key.

## Testing

Tests cover:

1. Exactly one coach definition for every N5 speaking item.
2. Complete and unique chunk ordering.
3. Existing local audio files for normal, slow, and chunk playback.
4. Correct particle-reading and pause metadata in curated scenes.
5. Library rendering for all three scenes.
6. Session rendering without the generic text input.
7. `steady` and `needs_practice` answer evaluation.
8. Microphone-unavailable fallback.
9. Existing retry scheduling for `needs_practice`.
10. Production build and browser acceptance for the library and today flow.

## Acceptance Criteria

1. Every existing N5 speaking item teaches pronunciation before self-assessment.
2. Learners can hear normal, slow, and chunk-level standard audio.
3. Every scene exposes kana, romaji, meaning, rhythm, and common-error guidance.
4. Learners can record and replay when microphone access is available.
5. The flow remains usable without microphone access.
6. No automatic pronunciation score is displayed.
7. Speaking outcomes update the existing learning evidence and retry flow.
8. Unit tests, audio validation, production build, and browser acceptance pass.

