import { createContext, useContext } from 'react';

// سياق الإطار العام: فتح الإعدادات والتنقل بين التبويبات
export const ShellContext = createContext({ openSettings: () => {}, goTo: () => {} });

export const useShell = () => useContext(ShellContext);
