'use strict'
const {query,inputSchema}=require('../web/compat')
const {rank,available}=require('../web/core')
const {parse,validFile}=require('../web/github')

const systems=Object.keys(available).filter(os=>os!=='unknown')
const architectures=[...new Set(systems.flatMap(os=>available[os]))]
const fileLimit=500
const releaseSchema={
  type:'object',additionalProperties:false,required:['system','files'],
  properties:{
    system:{type:'string',enum:systems,description:'Operating system of the target device.'},
    arch:{type:'string',enum:architectures,description:'Target CPU. Omit if unknown. Never infer it from the agent host.'},
    repo:{type:'string',description:'Optional GitHub owner/repo for project-specific filename rules.'},
    files:{type:'array',minItems:1,maxItems:fileLimit,uniqueItems:true,items:{type:'string',minLength:1,maxLength:400},
      description:'Exact asset filenames from a single GitHub Release, without paths or URLs.'}
  }
}
function matchRelease(args){
  if(!args||typeof args!=='object'||Array.isArray(args))throw Error('Expected an object')
  for(const key of Object.keys(args)){
    if(!Object.hasOwn(releaseSchema.properties,key))throw Error('Unknown field '+key+'; use system, arch, repo and files')
  }
  const {system,arch='unknown',files,repo}=args
  if(!systems.includes(system))throw Error('Expected system: '+systems.join('|'))
  if(!available[system].includes(arch))throw Error('Expected arch for '+system+': '+available[system].join('|'))
  if(!Array.isArray(files)||!files.length||files.length>fileLimit||!files.every(validFile)||new Set(files).size!==files.length)
    throw Error('Expected files: 1–'+fileLimit+' distinct filenames without paths or URLs')
  let project=''
  if(repo!==undefined){
    try{
      if(typeof repo!=='string'||repo.split('/').length!==2||repo.trim()!==repo)throw Error()
      project=parse(repo).repo
    }catch{throw Error('Expected repo: owner/repo')}
  }
  const {best,tied,list}=rank(files.map(name=>({name})),{os:system,arch},project)
  return {best:best?.name??null,tied:!!tied,
    files:list.map(({name,os,arch,kind,state})=>({name,os,arch,kind,state})),
    scope:'Filename hints only. A null best needs review. Verify the publisher, release notes and prerequisites before installing.'}
}

// One registry for CLI discovery, MCP tools/list and dispatch. Host probes stay CLI-only.
const entries=[
  {command:'search',run:query,tool:{
    name:'whichbuild_search',title:'Find local AI tools by task and hardware',
    description:'Search the offline AI catalog for subtitles (SRT), OCR, background removal, upscaling or local chat by OS, CPU/GPU, VRAM and interface. Cite measured configurations and flag missing evidence. No hardware probe or live GitHub search.',
    inputSchema
  }},
  {command:'match',run:matchRelease,tool:{
    name:'whichbuild_match_release_assets',title:'Choose a GitHub Release download',
    description:'Rank GitHub Release asset filenames for a target OS and CPU (x64, ARM64, etc.). Supply filenames from one release. No network access or downloads. If best is null, explain the ambiguity.',
    inputSchema:releaseSchema
  }}
]
for(const {tool} of entries)tool.annotations={readOnlyHint:true,openWorldHint:false}
module.exports=entries
