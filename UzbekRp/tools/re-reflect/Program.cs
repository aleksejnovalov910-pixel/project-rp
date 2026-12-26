using System;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.Loader;
using System.Text.RegularExpressions;
using System.Collections.Generic;
using System.Diagnostics;

class DirLoadContext : AssemblyLoadContext
{
    private readonly string _dir;
    public DirLoadContext(string dir) : base(isCollectible: true) { _dir = dir; }
    protected override Assembly Load(AssemblyName assemblyName)
    {
        var path = Path.Combine(_dir, assemblyName.Name + ".dll");
        return File.Exists(path) ? LoadFromAssemblyPath(path) : null;
    }
}

class Program
{
    const BindingFlags MF = BindingFlags.Instance | BindingFlags.Static | BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.DeclaredOnly;

    static int CountRemoteEvents(Type t)
    {
        int c = 0;
        foreach (var m in t.GetMethods(MF))
        {
            try
            {
                foreach (var a in m.GetCustomAttributesData())
                {
                    var name = a.AttributeType.Name;
                    if (name.IndexOf("RemoteEvent", StringComparison.OrdinalIgnoreCase) >= 0) c++;
                }
            }
            catch { }
        }
        return c;
    }

    static void Main(string[] args)
    {
        var dir = args[0];
        var log = args[1];
        var alc = new DirLoadContext(dir);
        var asm = alc.LoadFromAssemblyPath(Path.Combine(dir, "NeptuneEvo.dll"));
        Type[] types;
        try { types = asm.GetTypes(); }
        catch (ReflectionTypeLoadException ex) { types = ex.Types.Where(t => t != null).ToArray(); }
        Console.WriteLine("types=" + types.Length);
        var byFull = new Dictionary<string, Type>();
        foreach (var t in types)
        {
            if (t.FullName != null && !byFull.ContainsKey(t.FullName)) byFull[t.FullName] = t;
        }

        var text = File.ReadAllText(log);
        var boots = Regex.Matches(text, @"SERVER STARTED AT");
        var lastBoot = boots[boots.Count - 1];
        var slice = text.Substring(lastBoot.Index);
        var names = Regex.Matches(slice, @"instantiating (.+?)\.\.")
            .Cast<Match>().Select(m => m.Groups[1].Value).ToList();
        var actual = Regex.Matches(slice, @"loading remote events\.\. found (\d+)")
            .Cast<Match>().Select(m => int.Parse(m.Groups[1].Value)).ToList();
        Console.WriteLine("scripts=" + names.Count + " actualBatches=" + actual.Count);

        Type Resolve(string n)
        {
            if (byFull.TryGetValue(n, out var t)) return t;
            return types.FirstOrDefault(x => x.Name == n || x.FullName == n);
        }

        var re = new Dictionary<string, int>();
        var methods = new Dictionary<string, int>();
        foreach (var n in names)
        {
            var t = Resolve(n);
            if (t == null) { re[n] = -1; methods[n] = -1; continue; }
            re[n] = CountRemoteEvents(t);
            methods[n] = t.GetMethods(MF).Length;
        }

        foreach (var x in re.OrderByDescending(kv => kv.Value).Take(12))
            Console.WriteLine("TOP_RE " + x.Value + " " + x.Key);

        foreach (var x in methods.OrderByDescending(kv => kv.Value).Take(12))
            Console.WriteLine("TOP_M " + x.Value + " RE=" + re[x.Key] + " " + x.Key);

        var nz = names.Where(n => re[n] > 0).ToList();
        int match = 0;
        while (match < actual.Count && match < nz.Count && actual[match] == re[nz[match]]) match++;
        Console.WriteLine("NZ_MATCH=" + match + "/" + actual.Count);
        if (match > 0 && match == actual.Count)
        {
            Console.WriteLine("LAST " + nz[match - 1] + " RE=" + re[nz[match - 1]] + " methods=" + methods[nz[match - 1]]);
            if (match < nz.Count)
                Console.WriteLine("NEXT_NZ " + nz[match] + " RE=" + re[nz[match]] + " methods=" + methods[nz[match]]);
            var lastIdx = names.IndexOf(nz[match - 1]);
            Console.WriteLine("Following scripts:");
            for (int i = lastIdx + 1; i < Math.Min(names.Count, lastIdx + 30); i++)
                Console.WriteLine("  " + i + " M=" + methods[names[i]] + " RE=" + re[names[i]] + " " + names[i]);
        }
        else
        {
            Console.WriteLine("Divergence:");
            for (int i = Math.Max(0, match - 2); i < Math.Min(actual.Count, match + 8); i++)
            {
                var n = i < nz.Count ? nz[i] : "?";
                var r = i < nz.Count ? re[n].ToString() : "?";
                Console.WriteLine("i=" + i + " actual=" + actual[i] + " expect=" + r + " " + n);
            }
            // Try greedy
            int iName = 0;
            var mapped = new List<string>();
            foreach (var a in actual)
            {
                while (iName < names.Count && re[names[iName]] != a) iName++;
                if (iName >= names.Count) { Console.WriteLine("GREEDY_FAIL at " + mapped.Count + " need " + a); break; }
                mapped.Add(names[iName]);
                iName++;
            }
            if (mapped.Count == actual.Count)
            {
                Console.WriteLine("GREEDY ok last=" + mapped[mapped.Count - 1]);
                var idx = names.IndexOf(mapped[mapped.Count - 1]);
                for (int i = idx + 1; i < Math.Min(names.Count, idx + 20); i++)
                    Console.WriteLine("  next " + i + " M=" + methods[names[i]] + " RE=" + re[names[i]] + " " + names[i]);
            }
        }

        // Time reflection on Chars.Repository
        var repo = Resolve("NeptuneEvo.Chars.Repository");
        if (repo != null)
        {
            var sw = Stopwatch.StartNew();
            var c = CountRemoteEvents(repo);
            sw.Stop();
            Console.WriteLine("Repository CountRE=" + c + " methods=" + repo.GetMethods(MF).Length + " in " + sw.ElapsedMilliseconds + "ms");
        }
    }
}
