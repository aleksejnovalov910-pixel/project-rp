using System;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.Loader;

class MultiDirLoadContext : AssemblyLoadContext
{
    readonly string[] _dirs;
    public MultiDirLoadContext(params string[] dirs) : base(true) { _dirs = dirs; }
    protected override Assembly Load(AssemblyName n)
    {
        foreach (var dir in _dirs)
        {
            var p = Path.Combine(dir, n.Name + ".dll");
            if (File.Exists(p)) return LoadFromAssemblyPath(p);
        }
        return null;
    }
}

class Program
{
    static void Main()
    {
        var ne = @"C:\Users\Admin\Desktop\Life5RP-repo\dotnet\resources\NeptuneEvo\bin\x64\Debug\netcoreapp3.1";
        var rt = @"C:\Users\Admin\Desktop\Life5RP-repo\dotnet\runtime";
        var alc = new MultiDirLoadContext(ne, rt);
        var boot = alc.LoadFromAssemblyPath(Path.Combine(rt, "Bootstrapper.dll"));
        var reAttr = boot.GetTypes().First(t => t.Name == "RemoteEventAttribute");
        Console.WriteLine("RemoteEventAttribute from " + reAttr.Assembly.Location);
        foreach (var c in reAttr.GetConstructors())
            Console.WriteLine("ctor " + c);

        var sw = Stopwatch.StartNew();
        for (int i = 0; i < 200; i++)
            Activator.CreateInstance(reAttr, "server.test." + i);
        Console.WriteLine("200 ctors in " + sw.ElapsedMilliseconds + "ms");

        var asm = alc.LoadFromAssemblyPath(Path.Combine(ne, "NeptuneEvo.dll"));
        Type[] types;
        try { types = asm.GetTypes(); }
        catch (ReflectionTypeLoadException ex) { types = ex.Types.Where(t => t != null).ToArray(); }

        const BindingFlags MF = BindingFlags.Instance | BindingFlags.Static | BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.DeclaredOnly;
        foreach (var name in new[] {
            "NeptuneEvo.Character.HobbySkills.Cooking.Repository",
            "NeptuneEvo.Character.Delete.Events",
            "NeptuneEvo.Character.Create.Events",
            "NeptuneEvo.Character.Config.Events",
            "NeptuneEvo.Casino.BlackJack"
        })
        {
            var t = types.FirstOrDefault(x => x.FullName == name);
            if (t == null) { Console.WriteLine(name + " MISSING"); continue; }
            sw.Restart();
            try
            {
                foreach (var m in t.GetMethods(MF))
                {
                    var attrs = m.GetCustomAttributes(false);
                    foreach (var a in attrs)
                        if (a.GetType().Name.Contains("RemoteEvent"))
                            Console.WriteLine(name + "." + m.Name + " OK");
                }
                Console.WriteLine(name + " done " + sw.ElapsedMilliseconds + "ms");
            }
            catch (Exception e)
            {
                Console.WriteLine(name + " FAIL " + e.GetType().Name + ": " + e.Message);
            }
        }

        // Count how many RemoteEvent attrs across all Script types (materialize)
        sw.Restart();
        int ok = 0, fail = 0;
        foreach (var t in types)
        {
            if (t.BaseType?.Name != "Script") continue;
            try
            {
                foreach (var m in t.GetMethods(MF))
                {
                    foreach (var a in m.GetCustomAttributes(false))
                        if (a.GetType().Name.Contains("RemoteEvent")) ok++;
                }
            }
            catch { fail++; Console.WriteLine("fail type " + t.FullName); }
        }
        Console.WriteLine("all scripts RE materialized ok=" + ok + " failTypes=" + fail + " in " + sw.ElapsedMilliseconds + "ms");
    }
}
