// Business markers are planted server-side (CheckpointMarker.GroundOffset = -1).
// Do not remap them to the player's Z: that lifts the cylinder into the air.

global.getGroundSnappedMarkerPosition = (position) => position;

global.getNearestGroundZ = (position) => {
	if (!position || !Number.isFinite(Number(position.z))) return null;
	return Number(position.z);
};
