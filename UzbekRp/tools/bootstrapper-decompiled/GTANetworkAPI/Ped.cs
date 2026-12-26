using Bootstrapper;
using RAGE;

namespace GTANetworkAPI;

public class Ped : Entity
{
	public Player Controller
	{
		get
		{
			return Entities.Players.GetAt(Rage.GetPedController(base.Id));
		}
		set
		{
			Rage.SetPedController(base.Id, (value != null) ? value.Id : ushort.MaxValue);
		}
	}

	public Ped(NetHandle handle)
		: base(handle)
	{
	}
}
