import AdminAuth from '@/components/admin/AdminAuth';
import AdminDashboard from '@/components/admin/AdminDashboard';

export default function Admin() {
  return (
    <AdminAuth>
      {(user, signOut) => <AdminDashboard onSignOut={signOut} key={user.email ?? 'admin'} />}
    </AdminAuth>
  );
}
