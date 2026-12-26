namespace GTANetworkAPI;

/// <summary>
/// Used to cancel events.
/// </summary>
public class CancelEventArgs
{
	public bool Cancel { get; set; }

	public CancelEventArgs()
	{
		Cancel = false;
	}

	public CancelEventArgs(bool cancel)
	{
		Cancel = cancel;
	}
}
