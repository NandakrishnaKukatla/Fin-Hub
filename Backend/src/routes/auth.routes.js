import { Router } from 'express';
import * as authController from '../controllers/auth.controller.js';
import {
  registerValidator,
  loginValidator,
  googleLoginValidator,
} from '../validators/auth.validator.js';
import validate from '../middlewares/validate.middleware.js';
import { protect } from '../middlewares/auth.middleware.js';

const router = Router();

router.post('/register', registerValidator, validate, authController.register);

router.post('/login', loginValidator, validate, authController.login);

router.post('/google', googleLoginValidator, validate, authController.googleLogin);

router.get('/me', protect, authController.getMe);

router.post('/logout', protect, authController.logout);

export default router;
