import { z } from "zod";

// Password policy: min 10 chars, not containing parts of name/email
export const passwordSchema = z
  .string()
  .min(10, "Password must be at least 10 characters long.");

export const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address."),
  password: z.string().min(1, "Password is required."),
  remember: z.boolean().default(false),
});

export const registerSchema = z
  .object({
    full_name: z
      .string()
      .min(2, "Full name must be at least 2 characters.")
      .max(100, "Full name cannot exceed 100 characters."),
    email: z.string().email("Please enter a valid email address."),
    password: passwordSchema,
    confirm_password: z.string().min(1, "Please confirm your password."),
    role: z.enum(["citizen", "volunteer"], {
      required_error: "Please select an account role.",
    }),
    phone: z.string().optional().or(z.literal("")),
    // Volunteer specific fields
    skills: z.array(z.string()).optional(),
    vehicle_type: z.string().optional().or(z.literal("")),
    is_available: z.boolean().optional().default(true),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "Passwords do not match.",
    path: ["confirm_password"],
  })
  .refine(
    (data) => {
      const emailPrefix = data.email.split("@")[0].toLowerCase();
      if (emailPrefix.length >= 3 && data.password.toLowerCase().includes(emailPrefix)) {
        return false;
      }
      return true;
    },
    {
      message: "Password must not contain parts of your email address.",
      path: ["password"],
    }
  );

export const forgotPasswordSchema = z.object({
  email: z.string().email("Please enter a valid email address."),
});

export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirm_password: z.string().min(1, "Please confirm your new password."),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "Passwords do not match.",
    path: ["confirm_password"],
  });

export const changePasswordSchema = z
  .object({
    current_password: z.string().min(1, "Current password is required."),
    new_password: passwordSchema,
    confirm_password: z.string().min(1, "Please confirm your new password."),
  })
  .refine((data) => data.new_password === data.confirm_password, {
    message: "New passwords do not match.",
    path: ["confirm_password"],
  })
  .refine((data) => data.current_password !== data.new_password, {
    message: "New password must be different from your current password.",
    path: ["new_password"],
  });

export const contactMessageSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters."),
  email: z.string().email("Please enter a valid email address."),
  message: z.string().min(10, "Message must be at least 10 characters long."),
  website_url: z.string().optional(), // Honeypot field
});
