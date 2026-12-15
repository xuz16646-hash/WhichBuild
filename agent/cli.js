#!/usr/bin/env node
'use strict'
const entries=require('./tools')
try{
  const args=process.argv.slice(2)
  if(args[0]==='check'){
    const {check,describe,usage}=require('./check')
    if(args[1]==='--help')console.log(usage)
    else{
      const result=check(args.slice(1))
      console.log(args.includes('--json')?JSON.stringify(result,null,2):describe(result))
      if(result.englishLineTest&&result.englishLineTest.status!=='passed')process.exitCode=1
    }
  }else if(args[0]==='tools'&&args.length===1){
    console.log(JSON.stringify(entries.map(({command,tool})=>({command,...tool})),null,2))
  }else{
    // Keep the original bare query and --help schema for existing callers.
    const command=entries.some(e=>e.command===args[0])?args.shift():'search'
    const {run,tool}=entries.find(e=>e.command===command)
    if(args.length>1)throw Error('Pass one JSON object or - for stdin. See node agent/cli.js tools')
    const raw=args[0]==='-'?require('node:fs').readFileSync(0,'utf8'):args[0]
    console.log(JSON.stringify(args[0]==='--help'?tool.inputSchema:run(JSON.parse(raw??'{}')),null,2))
  }
}catch(e){console.error(JSON.stringify({error:e.message}));process.exitCode=2}
