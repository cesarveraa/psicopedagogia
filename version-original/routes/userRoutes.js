import express from 'express';
import {
    registerUser,
    loginUser,
    userProfile,
    updateProfile,
    updateProfilePicture,
    getAllUsers,
    deleteUser,
    requestPasswordReset,
    resetPassword,
    verifyResetToken,
    saveSchedule // Importar la función saveSchedule
} from '../controllers/userControllers';
import { adminGuard, authGuard } from '../middleware/authMiddleware';

const router = express.Router();

router.post('/register', registerUser);
router.post('/login', loginUser);
router.get('/profile', authGuard, userProfile);
router.put('/updateProfile/:userId', authGuard, updateProfile);
router.put('/updateProfilePicture', authGuard, updateProfilePicture);
router.get('/', authGuard, adminGuard, getAllUsers);
router.delete('/:userId', authGuard, adminGuard, deleteUser);
router.post('/requestPasswordReset', requestPasswordReset);
router.post('/resetPassword', resetPassword);
router.post('/verifyResetToken', verifyResetToken);
router.post('/saveSchedules', authGuard, saveSchedule); // Añadir la nueva ruta para guardar horarios

export default router;
