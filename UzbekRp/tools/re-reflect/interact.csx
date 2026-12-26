using System;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.Loader;
class DirLoadContext : AssemblyLoadContext {
  readonly string _dir;
  public DirLoadContext(string dir) : base(true) { _dir = dir; }
  protected override Assembly Load(AssemblyName n) {
    var p = Path.Combine(_dir, n.Name + ".dll");
    return File.Exists(p) ? LoadFromAssemblyPath(p) : null;
  }
}
var dir = args[0];
var alc = new DirLoadContext(dir);
var asm = alc.LoadFromAssemblyPath(Path.Combine(dir, "NeptuneEvo.dll"));
Type[] types; try { types = asm.GetTypes(); } catch (ReflectionTypeLoadException ex) { types = ex.Types.Where(t=>t!=null).ToArray(); }
var list = new System.Collections.Generic.List<string>();
foreach (var t in types) {
  foreach (var m in t.GetMethods(BindingFlags.Public|BindingFlags.NonPublic|BindingFlags.Instance|BindingFlags.Static|BindingFlags.DeclaredOnly)) {
    try {
      foreach (var a in m.GetCustomAttributesData()) {
        if (a.AttributeType.Name.Contains("Interaction")) {
          list.Add((m.IsStatic?"static":"INSTANCE") + " " + t.FullName + "." + m.Name);
        }
      }
    } catch {}
  }
}
Console.WriteLine("interactions=" + list.Count);
foreach (var x in list.Where(s => s.StartsWith("INSTANCE")).Take(40)) Console.WriteLine(x);
Console.WriteLine("instance_count=" + list.Count(s => s.StartsWith("INSTANCE")));
