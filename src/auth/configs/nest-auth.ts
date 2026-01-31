import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { PrismaService } from '../../prisma/prisma.service';
import { QueueService } from '../../email/queue.service';
import {
  twoFactor,
  username,
  magicLink,
  admin as adminPlugin,
  lastLoginMethod,
  openAPI,
  multiSession,
  emailOTP,
  bearer,
} from 'better-auth/plugins';
import { username as usernameSchema } from './common';
import { admin, employee, ac as adminAc } from './permission/admin.permission';
import { expo } from '@better-auth/expo';

export const nestAuth = (prisma: PrismaService, emailQueue: QueueService) => {
  return betterAuth({
    database: prismaAdapter(prisma, {
      provider: 'postgresql',
    }),
    user: {
      changeEmail: {
        enabled: true,
        sendChangeEmailVerification: async ({ user, newEmail, url }) => {
          await emailQueue.changeEmail({ user, url, email: newEmail });
        },
      },
    },
    emailAndPassword: {
      requireEmailVerification: true,
      enabled: true,
      sendResetPassword: async ({ user, url }) => {
        await emailQueue.resetPassword({ user, url });
      },
    },
    emailVerification: {
      sendVerificationEmail: async ({ user, url }) => {
        await emailQueue.verificationEmail({ user, url });
      },
      sendOnSignUp: true,
      autoSignInAfterVerification: true,
      afterEmailVerification: async (user) => {
        await emailQueue.welcomeEmail({ user });
      },
    },
    account: {
      accountLinking: {
        enabled: true,
      },
    },
    plugins: [
      bearer(),
      expo(),
      emailOTP({
        async sendVerificationOTP({ email, otp, type }) {
          if (type === 'sign-in') {
            await emailQueue.signInOTP({ email, otp });
          } else if (type === 'email-verification') {
            await emailQueue.emailVerificationOTP({ email, otp });
          } else {
            await emailQueue.resetPasswordOTP({ email, otp });
          }
        },
      }),
      multiSession(),
      twoFactor({
        issuer: 'vaultkey',
        otpOptions: {
          sendOTP: async ({ user, otp }) => {
            await emailQueue.OTPEmail({ user, otp });
          },
        },
      }),
      username({
        usernameValidator: (username) => {
          return usernameSchema.safeParse(username).success;
        },
      }),
      magicLink({
        sendMagicLink: async ({ email, url }) => {
          await emailQueue.magicLink({ email, url });
        },
      }),
      adminPlugin({
        defaultRole: 'employee',
        ac: adminAc,
        roles: {
          admin,
          employee,
        },
      }),
      lastLoginMethod(),
      ...(process.env.NODE_ENV !== 'production' ? [openAPI()] : []),
    ],
    session: {
      cookieCache: {
        enabled: true,
        maxAge: 60, //seconds
      },
    },
    secret: process.env.BETTER_AUTH_SECRET!,
    trustedOrigins: [
      ...process.env.TRUSTED_CLIENT_URL!.split(','),
      ...(process.env.NODE_ENV === 'development'
        ? [
            'exp://', // Trust all Expo URLs (prefix matching)
            'exp://**', // Trust all Expo URLs (wildcard matching)
            'exp://192.168.*.*:*/**', // Trust 192.168.x.x IP range with any port and path
          ]
        : []),
    ],
    url: process.env.BETTER_AUTH_URL!,
  });
};
