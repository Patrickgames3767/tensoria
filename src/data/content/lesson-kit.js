import { isText } from "../checks.js?v=32";

// Keep the worked example and two exercises in the same lesson record.
export function courseLesson({ title, blurb, flow, visual, code, lab, quiz, challenge, points, libs, docs, tool, artifact, local, files }) {
  const [labFile, labTask, labStarter, labOutput, hint] = lab;
  const [name, task, data, requirements, limits, hints, file, starter, output] = challenge;
  return {
    title, blurb, theory: { flow }, visual, code, quiz, tool,
    lab: {
      runnable: !local, local, file: labFile, task: labTask, starter: labStarter, hint,
      output: labOutput, check: isText(labOutput)
    },
    challenge: {
      runnable: !local, local, name, task, data, req: [requirements], limits: [limits],
      hints, file, starter, output, artifact, files, check: isText(output)
    },
    summary: { points, libs, docs }
  };
}

export function lessonQuiz(q, options, a, why) {
  return { q, options, a, why };
}

export function lessonPrediction({ q, options, a, why }, retry) {
  return { predict: { q, options: options.map((label, index) => [label, index === a ? why : retry]) } };
}
