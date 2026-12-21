import json, pathlib, re, sys, urllib.request, hashlib
stage=pathlib.Path(sys.argv[1]); names="sidebar button card alert input select table dialog dropdown-menu sheet tooltip separator badge avatar skeleton breadcrumb checkbox label textarea switch tabs scroll-area".split()
colors=['background', 'foreground', 'card', 'card-foreground', 'popover', 'popover-foreground', 'primary', 'primary-foreground', 'secondary', 'secondary-foreground', 'muted', 'muted-foreground', 'accent', 'accent-foreground', 'destructive', 'border', 'input', 'ring', 'sidebar', 'sidebar-foreground', 'sidebar-primary', 'sidebar-primary-foreground', 'sidebar-accent', 'sidebar-accent-foreground', 'sidebar-border', 'sidebar-ring']
seen=set(); deps=set(); generated={}
# Official Radix New York Tailwind v4 registry. No CLI writes to the project.
def fetch(name):
 if name in seen: return
 if not re.fullmatch(r'[a-z0-9-]+',name): raise ValueError('Unsupported registry dependency: '+name)
 seen.add(name)
 url='https://ui.shadcn.com/r/styles/new-york-v4/'+name+'.json'
 with urllib.request.urlopen(url,timeout=30) as r: item=json.load(r)
 if item.get('name')!=name: raise ValueError('Unexpected registry item '+name)
 deps.update(d for d in (item.get('dependencies') or []) if d != "cn")
 for dep in item.get('registryDependencies') or []:
  if dep!='utils': fetch(dep)
 for f in item.get('files') or []:
  path=f['path']; filename=pathlib.PurePosixPath(path).name
  if not re.fullmatch(r'[a-z0-9-]+\.tsx?',filename): raise ValueError(path)
  target=('src/app/_lib/shadcn/hooks/' if '/hooks/' in path or f.get('type')=='registry:hook' else 'src/app/_components/shadcn/')+filename
  s=f['content']
  s=s.replace('@/components/ui/','@/app/_components/shadcn/').replace('@/lib/utils','@/app/_lib/shadcn/utils').replace('@/hooks/','@/app/_lib/shadcn/hooks/')
  # STEP 07 import repair
  s=s.replace('"cn"','"@/app/_lib/shadcn/utils"').replace("'cn'","'@/app/_lib/shadcn/utils'").replace("@/registry/new-york-v4/ui/","@/app/_components/shadcn/").replace("@/registry/new-york-v4/hooks/","@/app/_lib/shadcn/hooks/").replace("@/registry/new-york-v4/lib/utils","@/app/_lib/shadcn/utils")
  # Keep site palette intact: map semantic color utilities to uniquely named admin utilities.
  pattern=r'(?<![\w-])((?:bg|text|border|ring|ring-offset|outline|fill|stroke|from|to|via|divide|decoration|caret|accent)-)('+ '|'.join(sorted(colors,key=len,reverse=True))+r')(?![\w-])'
  s=re.sub(pattern,lambda m:m[1]+'cm-'+m[2],s)
  # Radix portals must inherit the admin token scope; keep their normal focus behavior.
  s=re.sub(r'<([A-Za-z]+Primitive\.Portal)(?=[\s/>])',r'<\1 container={typeof document === "undefined" ? undefined : document.querySelector<HTMLElement>(".admin-scope") ?? undefined}',s)
  if target in generated and generated[target]!=s: raise ValueError('Registry file conflict '+target)
  generated[target]=s
for name in names: fetch(name)
for p,s in generated.items():
 f=stage/p; f.parent.mkdir(parents=True,exist_ok=True); f.write_text(s)
(stage/'registry-dependencies.json').write_text(json.dumps(sorted(deps),indent=2))
(stage/'registry-hashes.json').write_text(json.dumps({p:hashlib.sha256(s.encode()).hexdigest() for p,s in generated.items()},indent=2))
