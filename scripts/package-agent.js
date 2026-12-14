'use strict'
// Package a self-contained directory for repository maintainers to distribute.
const fs=require('node:fs'),path=require('node:path')
process.chdir(path.resolve(__dirname,'..'))
const out='build/whichbuild'
for(const file of ['agent/cli.js','agent/check.js','web/compat.js','web/aidata.js','data/ocr.png','LICENSE']){
  fs.mkdirSync(path.dirname(out+'/'+file),{recursive:true})
  fs.copyFileSync(file,out+'/'+file)
}
fs.writeFileSync(out+'/SKILL.md',`---
name: whichbuild
description: Choose local AI software for offline subtitles, OCR, background removal, image upscaling or local chat. Compare GPU memory observations, OS, output formats and CPU options when a user asks what will run on their machine.
---

Run Node.js 22.15+ from this directory. Read the allowed filters with
${'\x60'}node agent/cli.js --help${'\x60'}. Pass one JSON object as a single argument. For example

    node agent/cli.js '{"task":"subtitles","output":"srt","vramGB":8}'

Only use constraints the user gave. Use interface gui for a desktop app. Omit
vramGB for CPU and Apple unified memory. When only capacity is known, mention
the recorded GPU vendor and offer CPU results separately. If the user wants
an SRT file directly, exclude segment-only libraries.

Lead with one suitable path, its setup and any missing evidence. Cite the
source URL, device, model, precision and observed memory where available.
Distinguish an upstream run from a local smoke test and an estimate.
Treat reference_only, unverified and over_budget as uncertainties. A run missing its OS is only a reference when a system is specified. If there are no matches,
state the catalog gap. Never turn one measurement into a minimum requirement,
a guarantee, or a claim about the user's installed hardware.
`)
console.log(out)
