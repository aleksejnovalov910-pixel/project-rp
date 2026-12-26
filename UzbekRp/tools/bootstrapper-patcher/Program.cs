using Mono.Cecil;
using Mono.Cecil.Cil;

if (args.Length != 2)
    throw new ArgumentException("Usage: bootstrapper-patcher <input.dll> <output.dll>");

using var assembly = AssemblyDefinition.ReadAssembly(args[0]);
var program = assembly.MainModule.GetType("GTANetworkInternals.Program");
var writeLine = program.Methods
    .SelectMany(method => method.Body?.Instructions ?? [])
    .Select(instruction => instruction.Operand)
    .OfType<MethodReference>()
    .First(method =>
        method.DeclaringType.FullName == "System.Console" &&
        method.Name == "WriteLine" &&
        method.Parameters.Count == 1 &&
        method.Parameters[0].ParameterType.FullName == "System.String");

var patched = 0;
foreach (var output in program.Methods.Where(method =>
             method.Name == "Output" &&
             method.Parameters.Count >= 1 &&
             method.Parameters[0].ParameterType.FullName == "System.String"))
{
    output.Body.ExceptionHandlers.Clear();
    output.Body.Variables.Clear();
    output.Body.Instructions.Clear();

    var il = output.Body.GetILProcessor();
    il.Append(il.Create(OpCodes.Ldarg_0));
    il.Append(il.Create(OpCodes.Call, writeLine));
    il.Append(il.Create(OpCodes.Ret));
    patched++;
}

if (patched == 0)
    throw new InvalidOperationException("No Program.Output overloads found");

assembly.Write(args[1]);
Console.WriteLine($"Patched {patched} output overloads.");
