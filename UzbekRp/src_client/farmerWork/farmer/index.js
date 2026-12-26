global.menuJobs = mp.browsers.new('package://cef/JobFarmer/index.html');
global.menuJobs.active = false;

mp.events.add("openJobsMenu", (json) => {
  if (!loggedin || chatActive || cuffed) return;
  global.menuOpen();
  global.menuJobs.active = true;
  setTimeout(function() {
    global.menuJobs.execute(`menuJobs.active=true`);
    global.menuJobs.execute(`menuJobs.setinfo(${json})`);
  }, 250);
});

mp.events.add("closeJobMenu", () => {
  setTimeout(function() {
		global.menuClose();
		global.menuJobs.active = false;
	}, 100);
});

mp.events.add("changeWorkState", (state, name) => {
  mp.events.callRemote("workstate", state, name);
});

var plantBlips = [];
var plantMarkers = [];
mp.events.add('createPlant', function (uid, names, type, position, scale, dimension, r, g, b) {
	try
	{
		if (plantBlips[uid] !== undefined) {
			plantBlips[uid].destroy();
			plantBlips[uid] = undefined;
		}
		if (plantMarkers[uid] !== undefined) {
			plantMarkers[uid].destroy();
			plantMarkers[uid] = undefined;
		}
		plantBlips[uid] = mp.blips.new(type, position, {
			name: names,
			scale: 1,
			color: 4,
			alpha: 255,
			drawDistance: 100,
			shortRange: false,
			rotation: 0,
			dimension: dimension
		});
		plantMarkers[uid] = mp.markers.new(type, position, scale, {
			visible: true,
			dimension: dimension,
			color: [r, g, b, 255]
		});
	}
	catch (e) { }
});

mp.events.add('deletePlant', function (uid) {
	if (plantBlips[uid] !== undefined) {
		plantBlips[uid].destroy();
		plantBlips[uid] = undefined;
		if (plantMarkers[uid] !== undefined) {
			plantMarkers[uid].destroy();
			plantMarkers[uid] = undefined;
		}
	}
});
