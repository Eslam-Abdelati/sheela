import { useMemo } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import {
    addNotification as addNotificationAction,
    markAsRead as markAsReadAction,
    clearAll as clearAllAction,
    setNotifications as setNotificationsAction,
    removeNotification as removeNotificationAction
} from './slices/notificationSlice';

export const useNotificationStore = (selector) => {
    const dispatch = useDispatch();
    const state = useSelector((state) => state.notifications);

    const actions = useMemo(() => ({
        addNotification: (notification) => dispatch(addNotificationAction(notification)),
        markAsRead: (id) => dispatch(markAsReadAction(id)),
        clearAll: (role) => dispatch(clearAllAction(role)),
        removeNotification: (id) => dispatch(removeNotificationAction(id)),
        setNotifications: (notifications) => dispatch(setNotificationsAction(notifications)),
    }), [dispatch]);

    const store = useMemo(() => ({
        ...state,
        ...actions,
    }), [state, actions]);

    return selector ? selector(store) : store;
};

