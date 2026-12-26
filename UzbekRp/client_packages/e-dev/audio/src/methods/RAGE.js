var RAGE = {
    Server(eventName, ...args) {
        try {
            mp.trigger("e-dev.vehicleAudio.server", eventName, ...args);
        }
        catch { console.log(`Call to Server: ${eventName} | ${args}`) }
    },
    
    Client(eventName, ...args) {
        try {
            mp.trigger(eventName, ...args);
        }
        catch { console.log(`Call to Client: ${eventName} | ${args}`) }
    }
};