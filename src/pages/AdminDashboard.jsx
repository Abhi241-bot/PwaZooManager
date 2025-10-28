import React, { useState, useEffect } from 'react';
import {
  Container,
  Box,
  Typography,
  Button,
  TextField,
  Paper,
  Grid,
  AppBar,
  Toolbar,
  IconButton,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Tabs,
  Tab,
  Switch,
  FormControlLabel,
  Chip
} from '@mui/material';
import {
  Logout,
  Add,
  Edit,
  Person,
  AdminPanelSettings,
  Assessment
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';

function AdminDashboard() {
  const { user, logout } = useAuth();
  const [tabValue, setTabValue] = useState(0);
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [reports, setReports] = useState([]);
  const [openRoleDialog, setOpenRoleDialog] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [newRole, setNewRole] = useState({
    name: '',
    description: '',
    hierarchy_level: 0,
    permissions: {
      manage_users: false,
      manage_roles: false,
      view_all_reports: false,
      manage_reports: false,
      delete_reports: false,
      view_reports: false,
      add_comments: false,
      update_report_status: false,
      view_sos_alerts: false,
      create_reports: false,
      upload_media: false,
      send_sos: false,
      view_own_reports: false
    }
  });

  useEffect(() => {
    fetchUsers();
    fetchRoles();
    fetchReports();
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await axios.get('/users');
      setUsers(response.data);
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  const fetchRoles = async () => {
    try {
      const response = await axios.get('/roles');
      setRoles(response.data);
    } catch (error) {
      console.error('Error fetching roles:', error);
    }
  };

  const fetchReports = async () => {
    try {
      const response = await axios.get('/reports');
      setReports(response.data);
    } catch (error) {
      console.error('Error fetching reports:', error);
    }
  };

  const handleCreateRole = async () => {
    try {
      await axios.post('/roles', newRole);
      setSuccess('Role created successfully!');
      setOpenRoleDialog(false);
      fetchRoles();
      setNewRole({
        name: '',
        description: '',
        hierarchy_level: 0,
        permissions: {}
      });
    } catch (error) {
      setError('Error creating role');
    }
  };

  const handleToggleUserStatus = async (userId, isActive) => {
    try {
      await axios.put(`/users/${userId}`, { is_active: !isActive });
      setSuccess('User status updated!');
      fetchUsers();
    } catch (error) {
      setError('Error updating user status');
    }
  };

  const handlePermissionChange = (permission) => {
    setNewRole({
      ...newRole,
      permissions: {
        ...newRole.permissions,
        [permission]: !newRole.permissions[permission]
      }
    });
  };

  return (
    <Box sx={{ flexGrow: 1 }}>
      <AppBar position="static">
        <Toolbar>
          <AdminPanelSettings sx={{ mr: 2 }} />
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            Admin Dashboard - {user?.full_name || user?.username}
          </Typography>
          <IconButton color="inherit" onClick={logout}>
            <Logout />
          </IconButton>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

        <Tabs value={tabValue} onChange={(e, v) => setTabValue(v)} sx={{ mb: 3 }}>
          <Tab label="Users Management" icon={<Person />} />
          <Tab label="Roles Management" icon={<AdminPanelSettings />} />
          <Tab label="Reports Overview" icon={<Assessment />} />
        </Tabs>

        {tabValue === 0 && (
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Username</TableCell>
                  <TableCell>Email</TableCell>
                  <TableCell>Full Name</TableCell>
                  <TableCell>Role</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {users.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell>{u.username}</TableCell>
                    <TableCell>{u.email}</TableCell>
                    <TableCell>{u.full_name || '-'}</TableCell>
                    <TableCell>{u.role?.name || '-'}</TableCell>
                    <TableCell>
                      <Chip
                        label={u.is_active ? 'Active' : 'Inactive'}
                        color={u.is_active ? 'success' : 'default'}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>
                      <Button
                        size="small"
                        onClick={() => handleToggleUserStatus(u.id, u.is_active)}
                      >
                        {u.is_active ? 'Deactivate' : 'Activate'}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        {tabValue === 1 && (
          <Box>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => setOpenRoleDialog(true)}
              sx={{ mb: 3 }}
            >
              Create New Role
            </Button>

            <Grid container spacing={2}>
              {roles.map((role) => (
                <Grid item xs={12} md={6} key={role.id}>
                  <Paper sx={{ p: 3 }}>
                    <Typography variant="h6">{role.name}</Typography>
                    <Typography variant="body2" color="text.secondary" gutterBottom>
                      {role.description}
                    </Typography>
                    <Typography variant="caption">
                      Hierarchy Level: {role.hierarchy_level}
                    </Typography>
                    <Box sx={{ mt: 2 }}>
                      <Typography variant="subtitle2">Permissions:</Typography>
                      {Object.entries(role.permissions || {}).map(([key, value]) => (
                        value && (
                          <Chip
                            key={key}
                            label={key.replace(/_/g, ' ')}
                            size="small"
                            sx={{ mr: 1, mt: 1 }}
                          />
                        )
                      ))}
                    </Box>
                  </Paper>
                </Grid>
              ))}
            </Grid>
          </Box>
        )}

        {tabValue === 2 && (
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Title</TableCell>
                  <TableCell>Animal</TableCell>
                  <TableCell>Creator</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Created At</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {reports.map((report) => (
                  <TableRow key={report.id}>
                    <TableCell>{report.title}</TableCell>
                    <TableCell>{report.animal_name} ({report.animal_type})</TableCell>
                    <TableCell>{report.creator?.username || '-'}</TableCell>
                    <TableCell>
                      <Chip
                        label={report.status}
                        color={
                          report.status === 'urgent' ? 'error' :
                          report.status === 'in_progress' ? 'warning' :
                          report.status === 'resolved' ? 'success' : 'default'
                        }
                        size="small"
                      />
                    </TableCell>
                    <TableCell>
                      {new Date(report.created_at).toLocaleString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Container>

      <Dialog open={openRoleDialog} onClose={() => setOpenRoleDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>Create New Role</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Role Name"
            value={newRole.name}
            onChange={(e) => setNewRole({ ...newRole, name: e.target.value })}
            sx={{ mt: 2, mb: 2 }}
          />
          <TextField
            fullWidth
            label="Description"
            value={newRole.description}
            onChange={(e) => setNewRole({ ...newRole, description: e.target.value })}
            sx={{ mb: 2 }}
          />
          <TextField
            fullWidth
            label="Hierarchy Level"
            type="number"
            value={newRole.hierarchy_level}
            onChange={(e) => setNewRole({ ...newRole, hierarchy_level: parseInt(e.target.value) })}
            sx={{ mb: 2 }}
          />
          <Typography variant="h6" sx={{ mt: 2, mb: 1 }}>
            Permissions
          </Typography>
          <Grid container spacing={1}>
            {Object.keys(newRole.permissions).map((permission) => (
              <Grid item xs={12} sm={6} key={permission}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={newRole.permissions[permission]}
                      onChange={() => handlePermissionChange(permission)}
                    />
                  }
                  label={permission.replace(/_/g, ' ').toUpperCase()}
                />
              </Grid>
            ))}
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenRoleDialog(false)}>Cancel</Button>
          <Button onClick={handleCreateRole} variant="contained">
            Create Role
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default AdminDashboard;
