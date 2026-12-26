namespace GTANetworkAPI;

public enum Event
{
	/// <summary>
	/// Event has no parameters.
	/// </summary>
	ResourceStart,
	/// <summary>
	/// Event has no parameters.
	/// </summary>
	ResourceStop,
	/// <summary>
	/// Event Params: <see cref="T:System.String" /> resourceName
	/// </summary>
	ResourceStartEx,
	/// <summary>
	/// Event Params: <see cref="T:System.String" /> resourceName
	/// </summary>
	ResourceStopEx,
	/// <summary>
	/// Event Params: <see cref="T:System.String" /> mapName, <see cref="T:GTANetworkAPI.XmlGroup" /> map
	/// </summary>
	MapChange,
	/// <summary>
	/// Event Params: <see cref="T:GTANetworkAPI.Client" /> client, <see cref="T:System.String" /> message
	/// </summary>
	ChatMessage,
	/// <summary>
	/// Event has no parameters.
	/// </summary>
	Update,
	/// <summary>
	/// Event Params: <see cref="T:GTANetworkAPI.Entity" /> entity
	/// </summary>
	EntityCreated,
	/// <summary>
	/// Event Params: <see cref="T:GTANetworkAPI.Entity" /> entity
	/// </summary>
	EntityDeleted,
	/// <summary>
	/// Event Params: <see cref="T:GTANetworkAPI.NetHandle" /> entity, <see cref="T:System.UInt32" /> oldModel
	/// </summary>
	EntityModelChange,
	/// <summary>
	/// Event Params: <see cref="T:GTANetworkAPI.Client" /> client
	/// </summary>
	PlayerConnected,
	/// <summary>
	/// Event Params: <see cref="T:System.String" /> ip, <see cref="T:System.String" /> serial, <see cref="T:System.String" /> rgscName, <see cref="T:System.UInt64" /> rgscId, <see cref="T:GTANetworkAPI.CancelEventArgs" /> cancel
	/// </summary>
	IncomingConnection,
	/// <summary>
	/// Event Params: <see cref="T:GTANetworkAPI.Client" /> client
	/// </summary>
	PlayerDisconnected,
	/// <summary>
	/// Event Params: <see cref="T:GTANetworkAPI.Client" /> client
	/// </summary>
	PlayerSpawn,
	/// <summary>
	/// Event Params: <see cref="T:GTANetworkAPI.Client" /> client, <see cref="T:GTANetworkAPI.Client" /> killer, <see cref="T:System.UInt32" /> reason
	/// <para>Death reason can be of either <see cref="T:GTANetworkAPI.WeaponHash" /> or <see cref="T:GTANetworkAPI.DeathReason" /></para>
	/// </summary>
	PlayerDeath,
	/// <summary>
	/// Event Params: <see cref="T:GTANetworkAPI.Client" /> client, <see cref="T:System.Single" /> healthLoss, <see cref="T:System.Single" /> armorLoss
	/// </summary>
	PlayerDamage,
	/// <summary>
	/// Event Params: <see cref="T:GTANetworkAPI.Client" /> client, <see cref="T:GTANetworkAPI.Pickup" /> pickup
	/// </summary>
	PlayerPickup,
	/// <summary>
	/// Event Params: <see cref="T:GTANetworkAPI.Client" /> client, <see cref="T:GTANetworkAPI.WeaponHash" /> oldWeaponHash, <see cref="T:GTANetworkAPI.WeaponHash" /> newWeaponHash
	/// </summary>
	PlayerWeaponSwitch,
	/// <summary>
	/// Event Params: <see cref="T:GTANetworkAPI.Client" /> client
	/// </summary>
	PlayerDetonateStickies,
	/// <summary>
	/// Event Params: <see cref="T:GTANetworkAPI.Checkpoint" /> checkpoint, <see cref="T:GTANetworkAPI.Client" /> client
	/// </summary>
	PlayerEnterCheckpoint,
	/// <summary>
	/// Event Params: <see cref="T:GTANetworkAPI.Checkpoint" /> checkpoint, <see cref="T:GTANetworkAPI.Client" /> client
	/// </summary>
	PlayerExitCheckpoint,
	/// <summary>
	/// Event Params: <see cref="T:GTANetworkAPI.ColShape" /> colShape, <see cref="T:GTANetworkAPI.Client" /> client
	/// </summary>
	PlayerEnterColshape,
	/// <summary>
	/// Event Params: <see cref="T:GTANetworkAPI.ColShape" /> colShape, <see cref="T:GTANetworkAPI.Client" /> client
	/// </summary>
	PlayerExitColshape,
	/// <summary>
	/// Event Params: <see cref="T:GTANetworkAPI.Client" /> client, <see cref="T:GTANetworkAPI.Vehicle" /> vehicle, <see cref="T:System.SByte" /> seatID
	/// </summary>
	PlayerEnterVehicleAttempt,
	/// <summary>
	/// Event Params: <see cref="T:GTANetworkAPI.Client" /> client, <see cref="T:GTANetworkAPI.Vehicle" /> vehicle
	/// </summary>
	PlayerExitVehicleAttempt,
	/// <summary>
	/// Event Params: <see cref="T:GTANetworkAPI.Client" /> client, <see cref="T:GTANetworkAPI.Vehicle" /> vehicle, <see cref="T:System.SByte" /> seatID
	/// </summary>
	PlayerEnterVehicle,
	/// <summary>
	/// Event Params: <see cref="T:GTANetworkAPI.Client" /> client, <see cref="T:GTANetworkAPI.Vehicle" /> vehicle
	/// </summary>
	PlayerExitVehicle,
	/// <summary>
	/// Event Params: <see cref="T:GTANetworkAPI.Vehicle" /> vehicle, <see cref="T:System.Single" /> bodyHealthLoss, <see cref="T:System.Single" /> engineHealthLoss
	/// </summary>
	VehicleDamage,
	/// <summary>
	/// Event Params: <see cref="T:GTANetworkAPI.Vehicle" /> vehicle
	/// </summary>
	VehicleDeath,
	/// <summary>
	/// Event Params: <see cref="T:GTANetworkAPI.Vehicle" /> vehicle
	/// </summary>
	VehicleHornToggle,
	/// <summary>
	/// Event Params: <see cref="T:GTANetworkAPI.Vehicle" /> vehicle, <see cref="T:System.Boolean" /> oldValue
	/// </summary>
	VehicleSirenToggle,
	/// <summary>
	/// Event Params: <see cref="T:GTANetworkAPI.Vehicle" /> vehicle, <see cref="T:System.Int32" /> index
	/// </summary>
	VehicleDoorBreak,
	/// <summary>
	/// Event Params: <see cref="T:GTANetworkAPI.Vehicle" /> vehicle, <see cref="T:System.Int32" /> index
	/// </summary>
	VehicleWindowSmash,
	/// <summary>
	/// Event Params: <see cref="T:GTANetworkAPI.Vehicle" /> vehicle, <see cref="T:System.Int32" /> index
	/// </summary>
	VehicleTyreBurst,
	/// <summary>
	/// Event Params: <see cref="T:GTANetworkAPI.Vehicle" /> vehicle, <see cref="T:GTANetworkAPI.Vehicle" /> trailer
	/// </summary>
	VehicleTrailerChange,
	/// <summary>
	/// <para>Occurs when an exception is thrown in managed code, before the runtime searches
	/// the call stack for an exception handler in the application domain.</para>
	/// <para>Event Params: <see cref="T:System.Exception" /> exception</para>
	/// </summary>
	FirstChanceException,
	/// <summary>
	/// Occurs when an exception is not caught.
	/// Event Params: <see cref="T:System.Exception" /> exception
	/// </summary>
	UnhandledException,
	/// <summary>
	/// An invalid event for internal usage
	/// </summary>
	Invalid
}
