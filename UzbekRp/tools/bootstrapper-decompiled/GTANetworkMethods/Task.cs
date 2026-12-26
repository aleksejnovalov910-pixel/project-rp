using System;
using System.Threading.Tasks;
using GTANetworkAPI;
using GTANetworkInternals;

namespace GTANetworkMethods;

public class Task : Clean
{
	/// <summary>
	/// Runs thread-safe API code on main thread.
	/// </summary>
	/// <param name="task"></param>
	/// <param name="delayTime">should be in ms (milliseconds)</param>
	public void Run(Action task, long delayTime = 0L)
	{
		TaskMngr.Run(task, delayTime);
	}

	public Task<object> WaitForMainThread(long delayTime = 0L)
	{
		TaskCompletionSource<object> tsk = new TaskCompletionSource<object>();
		NAPI.Task.Run(delegate
		{
			tsk.SetResult(null);
		}, delayTime);
		return tsk.Task;
	}
}
