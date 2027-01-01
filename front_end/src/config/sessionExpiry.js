// When the login cookie expires mid-use the API answers 401. Forget the user, so that
// protected pages send them to the login screen instead of failing silently.
import axios from "axios";
import store from "../redux/reduxStore.js";
import { clearUserData } from "../redux/reduxReducers/authReducers.js";

axios.interceptors.response.use(undefined, (error) => {
    // A wrong password on a sign-in route is not an expired session
    const isAuthRoute = String(error.config?.url).includes("/auth/");
    if (error.response?.status === 401 && !isAuthRoute && store.getState().auth.userData) {
        store.dispatch(clearUserData());
    }
    return Promise.reject(error);
});
