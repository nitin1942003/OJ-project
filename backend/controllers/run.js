import { executeJob, isSupportedLanguage, LIMITS } from "../helpers/runner.js"

const run = async (req, res) => {
  const { language = 'cpp', code, input } = req.body

  if (code === undefined || code === null || String(code).trim() === '') {
    return res.status(400).json({ success: false, message: "Empty code" })
  }
  if (String(code).length > LIMITS.MAX_CODE_CHARS) {
    return res.status(400).json({ success: false, message: "Code is too long" })
  }
  if (!isSupportedLanguage(language)) {
    return res.status(400).json({ success: false, message: "Unsupported language" })
  }

  try {
    const job = await executeJob({
      language,
      code,
      inputs: [input ?? ''],
    })

    if (job.verdict === 'CE') {
      return res.json({
        success: false,
        verdict: 'CE',
        output: '',
        stderr: job.compileError || '',
        message: 'Compilation Error',
      })
    }

    const execution = job.runs[0]
    const verdict = execution.verdict === 'AC' ? 'OK' : execution.verdict
    const message = verdict === 'TLE'
      ? 'Time Limit Exceeded'
      : verdict === 'RE'
        ? 'Runtime Error'
        : undefined

    res.json({
      success: verdict === 'OK',
      verdict,
      output: execution.stdout,
      stderr: execution.stderr,
      message,
    })
  } catch (error) {
    console.error('Error in run function:', error)
    res.status(500).json({ success: false, message: "An error occurred while running the code" })
  }
}

export default run
