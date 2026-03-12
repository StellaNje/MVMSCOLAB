    // Return VAPID public key so the frontend can subscribe
    vapidPublicKey: publicProcedure.query(() => {
      return { key: process.env.VAPID_PUBLIC_KEY ?? "" };
    }),

    // Save a new push subscription for the logged-in user
    subscribe: protectedProcedure.input(z.object({
      endpoint: z.string().url(),
      p256dh: z.string().min(1),
      auth: z.string().min(1),
      userAgent: z.string().optional(),
    })).mutation(async ({ ctx, input }) => {
      await savePushSubscription({
        userId: ctx.user.id,
        endpoint: input.endpoint,
        p256dh: input.p256dh,
        auth: input.auth,
        userAgent: input.userAgent,
        notifyOnCheckIn: true,
        notifyOnPreReg: true,
        notifyOnBlacklist: true,
        active: true,
      });
      return { success: true };
    }),

    // Remove a push subscription (user unsubscribes)
    unsubscribe: protectedProcedure.input(z.object({
      endpoint: z.string(),
    })).mutation(async ({ ctx, input }) => {
      await deletePushSubscription(ctx.user.id, input.endpoint);
      return { success: true };
    }),

    // List user’s active subscriptions (for settings page)
    list: protectedProcedure.query(async ({ ctx }) => {
      return getUserPushSubscriptions(ctx.user.id);
    }),

    // Test push — send a test notification to the current user