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
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  List,
  ListItem,
  ListItemText,
  Badge
} from '@mui/material';
import {
  Logout,
  Notifications,
  Comment as CommentIcon
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import axios from 'axios';

function DoctorDashboard() {
  const { user, logout } = useAuth();
  const { notifications, clearNotification } = useSocket();
  const [reports, setReports] = useState([]);
  const [selectedReport, setSelectedReport] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [newStatus, setNewStatus] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    fetchReports();
  }, []);

  useEffect(() => {
    if (selectedReport) {
      fetchComments(selectedReport.id);
    }
  }, [selectedReport]);

  const fetchReports = async () => {
    try {
      const response = await axios.get('/reports');
      setReports(response.data);
    } catch (error) {
      console.error('Error fetching reports:', error);
    }
  };

  const fetchComments = async (reportId) => {
    try {
      const response = await axios.get(`/reports/${reportId}/comments`);
      setComments(response.data);
    } catch (error) {
      console.error('Error fetching comments:', error);
    }
  };

  const handleAddComment = async () => {
    if (!newComment.trim()) return;

    try {
      await axios.post('/comments', {
        report_id: selectedReport.id,
        content: newComment
      });
      setSuccess('Comment added successfully!');
      setNewComment('');
      fetchComments(selectedReport.id);
    } catch (error) {
      setError('Error adding comment');
    }
  };

  const handleUpdateStatus = async () => {
    if (!newStatus) return;

    try {
      await axios.put(`/reports/${selectedReport.id}`, {
        status: newStatus
      });
      setSuccess('Report status updated!');
      setSelectedReport({ ...selectedReport, status: newStatus });
      fetchReports();
    } catch (error) {
      setError('Error updating status');
    }
  };

  return (
    <Box sx={{ flexGrow: 1 }}>
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            Doctor Dashboard - {user?.full_name || user?.username}
          </Typography>
          <IconButton
            color="inherit"
            onClick={() => setShowNotifications(!showNotifications)}
          >
            <Badge badgeContent={notifications.length} color="error">
              <Notifications />
            </Badge>
          </IconButton>
          <IconButton color="inherit" onClick={logout}>
            <Logout />
          </IconButton>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

        {showNotifications && notifications.length > 0 && (
          <Paper sx={{ mb: 3, p: 2 }}>
            <Typography variant="h6" gutterBottom>
              SOS Alerts
            </Typography>
            <List>
              {notifications.map((notif, index) => (
                <ListItem key={index}>
                  <ListItemText
                    primary={notif.data.message}
                    secondary={`From: ${notif.data.creator} | Location: ${notif.data.location}`}
                  />
                  <Button onClick={() => clearNotification(index)}>Dismiss</Button>
                </ListItem>
              ))}
            </List>
          </Paper>
        )}

        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Typography variant="h5" gutterBottom>
              Animal Reports
            </Typography>
            {reports.map((report) => (
              <Card
                key={report.id}
                sx={{ mb: 2, cursor: 'pointer' }}
                onClick={() => setSelectedReport(report)}
              >
                <CardContent>
                  <Typography variant="h6">{report.title}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Animal: {report.animal_name} ({report.animal_type})
                  </Typography>
                  <Chip
                    label={report.status}
                    color={
                      report.status === 'urgent' ? 'error' :
                      report.status === 'in_progress' ? 'warning' :
                      report.status === 'resolved' ? 'success' : 'default'
                    }
                    size="small"
                    sx={{ mt: 1 }}
                  />
                  <Typography variant="caption" display="block" sx={{ mt: 1 }}>
                    {new Date(report.created_at).toLocaleString()}
                  </Typography>
                </CardContent>
              </Card>
            ))}
          </Grid>

          <Grid item xs={12} md={6}>
            {selectedReport ? (
              <Paper sx={{ p: 3 }}>
                <Typography variant="h5" gutterBottom>
                  Report Details
                </Typography>
                <Typography variant="h6">{selectedReport.title}</Typography>
                <Typography variant="body1" paragraph>
                  {selectedReport.description}
                </Typography>
                <Typography variant="body2">
                  <strong>Animal:</strong> {selectedReport.animal_name}
                </Typography>
                <Typography variant="body2">
                  <strong>Type:</strong> {selectedReport.animal_type}
                </Typography>
                <Typography variant="body2" gutterBottom>
                  <strong>Status:</strong> {selectedReport.status}
                </Typography>

                {selectedReport.image_urls && selectedReport.image_urls.length > 0 && (
                  <Box sx={{ mt: 2 }}>
                    <Typography variant="subtitle2">Images:</Typography>
                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                      {selectedReport.image_urls.map((url, index) => (
                        <img
                          key={index}
                          src={url}
                          alt={`Animal ${index + 1}`}
                          style={{ width: 100, height: 100, objectFit: 'cover' }}
                        />
                      ))}
                    </Box>
                  </Box>
                )}

                <Box sx={{ mt: 3 }}>
                  <FormControl fullWidth sx={{ mb: 2 }}>
                    <InputLabel>Update Status</InputLabel>
                    <Select
                      value={newStatus}
                      label="Update Status"
                      onChange={(e) => setNewStatus(e.target.value)}
                    >
                      <MenuItem value="pending">Pending</MenuItem>
                      <MenuItem value="in_progress">In Progress</MenuItem>
                      <MenuItem value="resolved">Resolved</MenuItem>
                      <MenuItem value="urgent">Urgent</MenuItem>
                    </Select>
                  </FormControl>
                  <Button
                    variant="contained"
                    fullWidth
                    onClick={handleUpdateStatus}
                    disabled={!newStatus}
                  >
                    Update Status
                  </Button>
                </Box>

                <Box sx={{ mt: 3 }}>
                  <Typography variant="h6" gutterBottom>
                    Comments
                  </Typography>
                  <List>
                    {comments.map((comment) => (
                      <ListItem key={comment.id} sx={{ bgcolor: '#f5f5f5', mb: 1, borderRadius: 1 }}>
                        <ListItemText
                          primary={comment.content}
                          secondary={`By: ${comment.author?.username} | ${new Date(comment.created_at).toLocaleString()}`}
                        />
                      </ListItem>
                    ))}
                  </List>
                  <TextField
                    fullWidth
                    multiline
                    rows={3}
                    placeholder="Add a comment..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    sx={{ mt: 2 }}
                  />
                  <Button
                    variant="contained"
                    startIcon={<CommentIcon />}
                    onClick={handleAddComment}
                    sx={{ mt: 1 }}
                  >
                    Add Comment
                  </Button>
                </Box>
              </Paper>
            ) : (
              <Paper sx={{ p: 3, textAlign: 'center' }}>
                <Typography variant="h6" color="text.secondary">
                  Select a report to view details
                </Typography>
              </Paper>
            )}
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
}

export default DoctorDashboard;
