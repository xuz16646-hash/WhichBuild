#!/usr/bin/env node
'use strict'
const {query,inputSchema}=require('../web/compat')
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
  }else{
    if(args.length>1)throw Error('Pass one JSON object, check or --help')
    console.log(JSON.stringify(args[0]==='--help'?inputSchema:query(JSON.parse(args[0]??'{}')),null,2))
  }
}catch(e){console.error(JSON.stringify({error:e.message}));process.exitCode=2}
