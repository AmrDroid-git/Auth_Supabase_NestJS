import { sha256 } from 'js-sha256';

export const hashPassword = (password: string): string => {
  return sha256(password);
};

export function validateAuthForm(
  type: 'login' | 'register' | 'reset-password',
  values: Record<string, any>,
): Record<string, string> {
  const errors: Record<string, string> = {};

  if (type === 'login' || type === 'register') {
    if (!/^\S+@\S+$/.test(values['email'] || '')) {
      errors['email'] = 'Invalid email';
    }
  }

  if (type === 'login') {
    if (!values['password'] || values['password'].length < 1) {
      errors['password'] = 'Password is required';
    }
  }

  if (type === 'register') {
    if (!values['name'] || values['name'].length < 1) {
      errors['name'] = 'Name is required';
    }
    if (!values['surname'] || values['surname'].length < 1) {
      errors['surname'] = 'Surname is required';
    }
    if (!values['dateOfBirth']) {
      errors['dateOfBirth'] = 'Date of birth is required';
    } else {
      const date = new Date(values['dateOfBirth']);
      const today = new Date();
      const age = today.getFullYear() - date.getFullYear();
      if (age < 18) {
        errors['dateOfBirth'] = 'You must be at least 18 years old';
      }
    }
    if (!values['phoneNo'] || values['phoneNo'].length < 1) {
      errors['phoneNo'] = 'Phone number is required';
    }

    const pwd = values['password'] || '';
    if (pwd.length < 8) {
      errors['password'] = 'Password must be at least 8 characters';
    } else if (!/[A-Z]/.test(pwd)) {
      errors['password'] = 'Password must contain at least one uppercase letter';
    } else if (!/[0-9]/.test(pwd)) {
      errors['password'] = 'Password must contain at least one number';
    } else if (!/[!@#$%^&*]/.test(pwd)) {
      errors['password'] = 'Password must contain at least one special character';
    }

    if (values['confirmPassword'] !== pwd) {
      errors['confirmPassword'] = 'Passwords do not match';
    }
  }

  if (type === 'reset-password') {
    const newPwd = values['newPassword'] || '';
    if (newPwd.length < 8) {
      errors['newPassword'] = 'Password must be at least 8 characters';
    } else if (!/[A-Z]/.test(newPwd)) {
      errors['newPassword'] = 'Password must contain at least one uppercase letter';
    } else if (!/[0-9]/.test(newPwd)) {
      errors['newPassword'] = 'Password must contain at least one number';
    } else if (!/[!@#$%^&*]/.test(newPwd)) {
      errors['newPassword'] = 'Password must contain at least one special character';
    }

    if (values['confirmPassword'] !== newPwd) {
      errors['confirmPassword'] = 'Passwords do not match';
    }
  }

  return errors;
}
