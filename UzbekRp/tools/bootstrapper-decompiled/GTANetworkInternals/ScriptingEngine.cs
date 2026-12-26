using System;
using System.Reflection;
using GTANetworkAPI;

namespace GTANetworkInternals;

internal class ScriptingEngine
{
	internal Script CompiledScript;

	internal string Filename { get; set; }

	internal Resources ResourceParent { get; set; }

	internal ScriptingEngine(Script script, string name, Resources parent)
	{
		CompiledScript = script;
		CompiledScript.ScriptingEngine = this;
		Filename = name;
		ResourceParent = parent;
	}

	internal void InvokeVoidMethod(string method, object[] args)
	{
		MethodInfo method2 = CompiledScript.GetType().GetMethod(method);
		if (method2 == null)
		{
			Program.Output("METHOD NOT ACCESSIBLE OR NOT FOUND: " + method);
		}
		else
		{
			method2.Invoke(CompiledScript, (args == null) ? null : ((args.Length == 0) ? null : args));
		}
	}

	internal dynamic InvokeMethod(string method, object[] args)
	{
		try
		{
			object result = null;
			MethodInfo method2 = CompiledScript.GetType().GetMethod(method);
			if (method2 == null)
			{
				Program.Output("METHOD NOT ACCESSIBLE OR NOT FOUND: " + method);
			}
			else
			{
				result = method2.Invoke(CompiledScript, (args == null) ? null : ((args.Length == 0) ? null : args));
			}
			return result;
		}
		catch (Exception ex)
		{
			Program.Output("ERROR: Method invocation failed for method " + method + "! (" + ex.Message + ")");
		}
		return null;
	}
}
