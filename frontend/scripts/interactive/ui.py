#!/usr/bin/env python3
"""ui.py texts | tap <text> [index] | has <text> | sh : thao tác Android qua uiautomator."""
import subprocess, sys, re, os
os.environ["PATH"]=os.path.expanduser("~/Library/Android/sdk/platform-tools:")+os.environ["PATH"]
def dump():
    subprocess.run(["adb","shell","uiautomator","dump","/sdcard/u.xml"],capture_output=True)
    return subprocess.run(["adb","exec-out","cat","/sdcard/u.xml"],capture_output=True,text=True).stdout
def nodes(x):
    out=[]
    for m in re.finditer(r'<node [^>]*?text="([^"]*)"[^>]*?content-desc="([^"]*)"[^>]*?bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',x):
        t,d,a,b,c,e=m.groups(); out.append((t or d,(int(a)+int(c))//2,(int(b)+int(e))//2))
    return out
cmd=sys.argv[1]
x=dump(); n=nodes(x)
if cmd=="texts": print(" | ".join(t for t,_,_ in n if t))
elif cmd=="has": print("yes" if any(sys.argv[2] in t for t,_,_ in n) else "no")
elif cmd=="tap":
    k=int(sys.argv[3]) if len(sys.argv)>3 else 0
    m=[(t,a,b) for t,a,b in n if sys.argv[2] in t]
    if len(m)<=k: print("NOT FOUND:",sys.argv[2]); sys.exit(1)
    subprocess.run(["adb","shell","input","tap",str(m[k][1]),str(m[k][2])]); print("tapped",m[k])
