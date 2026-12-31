import { spawn } from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { v4 as uuid } from 'uuid'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const jobsRoot = path.join(__dirname, 'jobs')

const COMPILE_LIMIT_MS = 10_000
const DEFAULT_RUN_LIMIT_MS = 2_000
const MAX_OUTPUT_CHARS = 100_000
const MAX_CODE_CHARS = 100_000

const LANGUAGES = new Set(['cpp', 'py', 'java'])

const VERDICT_MESSAGE = {
    AC: 'Accepted',
    WA: 'Wrong Answer',
    RE: 'Runtime Error',
    TLE: 'Time Limit Exceeded',
    CE: 'Compilation Error',
}

export const LIMITS = { COMPILE_LIMIT_MS, DEFAULT_RUN_LIMIT_MS, MAX_OUTPUT_CHARS, MAX_CODE_CHARS }

export function isSupportedLanguage(language) {
    return LANGUAGES.has(language)
}

export function normalizeOutput(value) {
    return String(value ?? '').replace(/\r\n/g, '\n').trim()
}

export function outputsMatch(actual, expected) {
    return normalizeOutput(actual) === normalizeOutput(expected)
}

function killTree(child) {
    if (!child?.pid) return
    try {
        process.kill(-child.pid, 'SIGKILL')
    } catch {
        try {
            child.kill('SIGKILL')
        } catch {
            // The process has already exited.
        }
    }
}

function runProcess(command, args, { cwd, input = '', timeoutMs }) {
    return new Promise((resolve) => {
        let stdout = ''
        let stderr = ''
        let timedOut = false
        let settled = false

        const child = spawn(command, args, {
            cwd,
            detached: true,
            stdio: ['pipe', 'pipe', 'pipe'],
        })

        const finish = (code) => {
            if (settled) return
            settled = true
            clearTimeout(timer)
            resolve({
                code: code ?? -1,
                stdout: stdout.slice(0, MAX_OUTPUT_CHARS),
                stderr: stderr.slice(0, MAX_OUTPUT_CHARS),
                timedOut,
            })
        }

        const timer = setTimeout(() => {
            timedOut = true
            killTree(child)
        }, timeoutMs)

        child.stdout.on('data', (chunk) => {
            if (stdout.length < MAX_OUTPUT_CHARS) stdout += chunk.toString()
        })
        child.stderr.on('data', (chunk) => {
            if (stderr.length < MAX_OUTPUT_CHARS) stderr += chunk.toString()
        })
        child.on('error', (error) => {
            stderr += error.message
            finish(-1)
        })
        child.on('close', (code) => finish(code))

        child.stdin.on('error', () => {})
        if (input) child.stdin.write(input)
        child.stdin.end()
    })
}

function extractJavaClassName(code) {
    const match = String(code).match(/(?:public\s+)?class\s+([A-Za-z_]\w*)/)
    return match?.[1] ?? null
}

async function prepareSource(jobDir, language, code) {
    if (language === 'cpp') {
        const sourcePath = path.join(jobDir, 'main.cpp')
        await fs.writeFile(sourcePath, code)
        return { sourcePath, binaryPath: path.join(jobDir, 'program') }
    }

    if (language === 'py') {
        const sourcePath = path.join(jobDir, 'main.py')
        await fs.writeFile(sourcePath, code)
        return { sourcePath }
    }

    const className = extractJavaClassName(code)
    if (!className) {
        return { compileError: 'Could not find a Java class declaration' }
    }
    const sourcePath = path.join(jobDir, `${className}.java`)
    await fs.writeFile(sourcePath, code.replace(/public\s+class/, 'class'))
    return { sourcePath, className }
}

async function compile(language, prepared, jobDir) {
    if (prepared.compileError) {
        return { ok: false, stderr: prepared.compileError }
    }

    if (language === 'py') {
        const result = await runProcess('python3', ['-m', 'py_compile', prepared.sourcePath], {
            cwd: jobDir,
            timeoutMs: COMPILE_LIMIT_MS,
        })
        if (result.timedOut) return { ok: false, stderr: 'Compilation timed out' }
        if (result.code !== 0) return { ok: false, stderr: result.stderr || result.stdout || 'Compilation failed' }
        return { ok: true }
    }

    if (language === 'cpp') {
        const result = await runProcess('g++', [prepared.sourcePath, '-O2', '-o', prepared.binaryPath], {
            cwd: jobDir,
            timeoutMs: COMPILE_LIMIT_MS,
        })
        if (result.timedOut) return { ok: false, stderr: 'Compilation timed out' }
        if (result.code !== 0) return { ok: false, stderr: result.stderr || 'Compilation failed' }
        return { ok: true }
    }

    const result = await runProcess('javac', [prepared.sourcePath, '-d', jobDir], {
        cwd: jobDir,
        timeoutMs: COMPILE_LIMIT_MS,
    })
    if (result.timedOut) return { ok: false, stderr: 'Compilation timed out' }
    if (result.code !== 0) return { ok: false, stderr: result.stderr || 'Compilation failed' }
    return { ok: true }
}

function executeOne(language, prepared, jobDir, input, timeLimitMs) {
    if (language === 'cpp') {
        return runProcess(prepared.binaryPath, [], { cwd: jobDir, input, timeoutMs: timeLimitMs })
    }
    if (language === 'py') {
        return runProcess('python3', [prepared.sourcePath], { cwd: jobDir, input, timeoutMs: timeLimitMs })
    }
    return runProcess('java', ['-cp', jobDir, prepared.className], { cwd: jobDir, input, timeoutMs: timeLimitMs })
}

export async function executeJob({ language, code, inputs, timeLimitMs = DEFAULT_RUN_LIMIT_MS }) {
    if (!isSupportedLanguage(language)) {
        return { verdict: 'CE', compileError: `Unsupported language: ${language}`, runs: [] }
    }

    const jobDir = path.join(jobsRoot, uuid())
    await fs.mkdir(jobDir, { recursive: true })

    try {
        const prepared = await prepareSource(jobDir, language, code ?? '')
        const compiled = await compile(language, prepared, jobDir)
        if (!compiled.ok) {
            return { verdict: 'CE', compileError: compiled.stderr, runs: [] }
        }

        const runs = []
        for (const input of inputs) {
            const result = await executeOne(language, prepared, jobDir, input ?? '', timeLimitMs)
            let verdict = 'AC'
            if (result.timedOut) verdict = 'TLE'
            else if (result.code !== 0) verdict = 'RE'
            runs.push({ ...result, verdict })
        }
        return { verdict: 'OK', runs }
    } finally {
        await fs.rm(jobDir, { recursive: true, force: true })
    }
}

function sampleFlags(testCases) {
    const anySample = testCases.some((testCase) => testCase.isSample)
    return testCases.map((testCase, index) => (anySample ? Boolean(testCase.isSample) : index === 0))
}

export function buildJudgeReport(testCases, job) {
    if (job.verdict === 'CE') {
        const detail = String(job.compileError || '').slice(0, 4000)
        return {
            success: false,
            verdict: 'CE',
            message: detail ? `${VERDICT_MESSAGE.CE}\n${detail}` : VERDICT_MESSAGE.CE,
            passed: 0,
            total: testCases.length,
            results: [],
        }
    }

    const samples = sampleFlags(testCases)
    const results = testCases.map((testCase, index) => {
        const run = job.runs[index]
        let verdict = 'RE'
        if (run?.verdict === 'TLE' || run?.verdict === 'RE') {
            verdict = run.verdict
        } else if (run) {
            verdict = outputsMatch(run.stdout, testCase.expectedOutput) ? 'AC' : 'WA'
        }

        const shaped = {
            index,
            verdict,
            isCorrect: verdict === 'AC',
            isSample: samples[index],
        }

        if (samples[index]) {
            shaped.input = testCase.input
            shaped.expectedOutput = testCase.expectedOutput
            shaped.userOutput = run?.stdout ?? ''
            if (run?.stderr) shaped.stderr = run.stderr
        }

        return shaped
    })

    const failed = results.find((result) => result.verdict !== 'AC')
    const verdict = failed ? failed.verdict : 'AC'
    const passed = results.filter((result) => result.verdict === 'AC').length

    return {
        success: verdict === 'AC',
        verdict,
        message: VERDICT_MESSAGE[verdict],
        passed,
        total: testCases.length,
        results,
    }
}
