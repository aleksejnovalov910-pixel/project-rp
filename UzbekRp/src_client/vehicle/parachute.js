//PARACHUTE
mp.events.add('playerExitVehicle', (player, vehicle) => {
	player.isFalling();
    player.giveWeapon(mp.joaat('gadget_parachute'),1000);
  });