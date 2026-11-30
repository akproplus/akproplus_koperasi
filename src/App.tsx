/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ErpProvider, useErp } from './shared/services/erpStore';
import { ErpShell } from './layout/ErpShell';
import { AuthPage } from './modules/auth';

function AppContent() {
  const { isAuthenticated } = useErp();
  return isAuthenticated ? <ErpShell /> : <AuthPage />;
}

export default function App() {
  return (
    <ErpProvider>
      <AppContent />
    </ErpProvider>
  );
}
