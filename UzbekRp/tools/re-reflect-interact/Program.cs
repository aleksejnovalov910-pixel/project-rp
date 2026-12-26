using System; using System.IO; using System.Linq; using System.Reflection; using System.Runtime.Loader;
class DirLoadContext : AssemblyLoadContext {
  readonly string _dir;
  public DirLoadContext(string dir) : base(true) { _dir = dir; }
  protected override Assembly Load(AssemblyName n) {
    var p = Path.Combine(_dir, n.Name + ".dll");
    return File.Exists(p) ? LoadFromAssemblyPath(p) : null;
  }
}
class P {
  static void Main(string[] args) {
    var dir = args[0];
    var alc = new DirLoadContext(dir);
    var asm = alc.LoadFromAssemblyPath(Path.Combine(dir, "NeptuneEvo.dll"));
    Type[] types; try { types = asm.GetTypes(); } catch (ReflectionTypeLoadException ex) { types = ex.Types.Where(t=>t!=null).ToArray(); }
    int inst=0, st=0;
    foreach (var t in types) {
      foreach (var m in t.GetMethods(BindingFlags.Public|BindingFlags.NonPublic|BindingFlags.Instance|BindingFlags.Static|BindingFlags.DeclaredOnly)) {
        try {
          foreach (var a in m.GetCustomAttributesData()) {
            if (a.AttributeType.Name.Contains("Interaction")) {
              if (m.IsStatic) { st++; } else { inst++; Console.WriteLine("INSTANCE " + t.FullName + "." + m.Name); }
            }
          }
        } catch {}
      }
    }
    Console.WriteLine("static="+st+" instance="+inst);
  }
}
