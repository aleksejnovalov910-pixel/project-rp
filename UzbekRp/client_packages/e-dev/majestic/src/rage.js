var RAGE = {
    Server: (eventName, ...args) => {
        try {
            mp.trigger("rage.callServer", eventName, ...args);
        }
        catch(e) { console.log(`callServer ${eventName} ${args}`); }
    },
    Client: (eventName, ...args) => {
        try {
            mp.trigger(eventName, ...args);
        }
        catch(e) { console.log(`call ${eventName} ${args}`); }
    }
}