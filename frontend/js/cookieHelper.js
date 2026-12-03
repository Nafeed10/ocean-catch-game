// Initial structure generated with AI; debugging, adjustments, and integration completed with my assistance.

// Centralized Cookie Session Manager

const CookieHelper = {
    setCookie(name, value, days = 1) {
        const expires = new Date(Date.now() + days * 86400 * 1000).toUTCString();
        const encodedValue = encodeURIComponent(value);
        document.cookie = `${name}=${encodedValue}; expires=${expires}; path=/; SameSite=Lax`;
    },

    getCookie(name) {
        const prefix = `${name}=`;
        const cookies = document.cookie.split(';');
        for (let rawCookie of cookies) {
            const cookie = rawCookie.trim();
            if (cookie.startsWith(prefix)) {
                const rawValue = cookie.substring(prefix.length);
                try {
                    return decodeURIComponent(rawValue.replace(/\+/g, ' '));
                } catch (e) {
                    return rawValue;
                }
            }
        }
        return null;
    },

    deleteCookie(name) {
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; SameSite=Lax`;
    },

    setUserSession(userObj, days = 1) {
        if (!userObj || !userObj.username) return;
        this.setCookie('oceanCatchUser', userObj.username, days);
        this.setCookie('oceanCatchData', JSON.stringify(userObj), days);
    },

    getCurrentUser() {
        return this.getCookie('oceanCatchUser');
    },

    getUserData() {
        const raw = this.getCookie('oceanCatchData');
        if (!raw) return null;
        try {
            return JSON.parse(raw);
        } catch (e) {
            return null;
        }
    },

    updateUserData(userObj, days = 1) {
        if (!userObj) return;
        if (userObj.username) {
            this.setCookie('oceanCatchUser', userObj.username, days);
        }
        this.setCookie('oceanCatchData', JSON.stringify(userObj), days);
    },

    clearSession() {
        this.deleteCookie('oceanCatchUser');
        this.deleteCookie('oceanCatchData');
    }
};

window.CookieHelper = CookieHelper;