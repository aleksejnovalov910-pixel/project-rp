import { writable } from 'svelte/store';
import { format } from 'api/formatter'

export const text = writable("");
export const selected = writable(false);

const _reportsDataStore = () => {

    let state = []
    const { subscribe, set } = writable(state);

    window.reportsStore = {
        addReport: (id_, author_, text_) => {
            text_ = format("parseDell", text_);
            const existingIndex = state.findIndex(r => r.id == id_);
            if (existingIndex !== -1) {
                state[existingIndex].author = author_;
                state[existingIndex].text = text_;
                set(state);
                return;
            }
            state.unshift({
                id: id_,
                author: author_,
                text: text_,
                blocked: false,
                blockedBy: ''
            });
            set(state);
        },
        setStatus: (id, name) => {
            const index = state.findIndex(r => r.id == id);
            if (state[index]) {
                if (name.length === 0) {
                    state[index].blocked = false;
                    state[index].blockedBy = "";
                } else {
                    state[index].blocked = true;
                    state[index].blockedBy = name;
                }
                set(state);
            }
        },

        deleteReport: (id) => {
            const index = state.findIndex(r => r.id == id);
            if (!state[index]) return;

            state.splice(index, 1);
            set(state);
        }
    }  
	return {
        subscribe,
        init: () => window.reports (),
	};
}

export const reportsData = _reportsDataStore();
