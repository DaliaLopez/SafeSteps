import { useContext } from 'react';
import { FeedbackContext } from '../context/feedbackContext';

/** Avisos (toast) y diálogos de confirmación con el estilo de la app. */
export const useFeedback = () => {
    const context = useContext(FeedbackContext);
    if (!context) throw new Error('useFeedback debe usarse dentro de FeedbackProvider');
    return context;
};
