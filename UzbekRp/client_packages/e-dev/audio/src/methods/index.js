const convecotrs = {
    PxToVW(px) {
        return (px / window.innerWidth) * 100;
    },
    PxToVH(px) {
        return (px / window.innerHeight) * 100;
    }
}

const JSON_FILES = {};

function readJson(jsonName) {
    fetch(`./json/${jsonName}.json`)
        .then(response => response.json())
        .then(data => {
            JSON_FILES[jsonName] = data;

            if (jsonName == "vehicle_audio")
                AudioPlayerUI.List = data.tracks;
        })
        .catch(error => console.error('Error reading JSON file:', error));
}

readJson("vehicle_audio");