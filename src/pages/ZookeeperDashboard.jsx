import React, { useState, useEffect, useRef } from 'react';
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
  CardMedia,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress
} from '@mui/material';
import {
  Logout,
  Mic,
  Stop,
  Upload,
  Add,
  Emergency,
  Image as ImageIcon,
  VideoLibrary
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';

function ZookeeperDashboard() {
  const { user, logout } = useAuth();
  const [reports, setReports] = useState([]);
  const [openForm, setOpenForm] = useState(false);
  const [recording, setRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    animal_name: '',
    animal_type: '',
    qa_schema: {}
  });
  const [images, setImages] = useState([]);
  const [videos, setVideos] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      const response = await axios.get('/reports');
      setReports(response.data);
    } catch (error) {
      console.error('Error fetching reports:', error);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
        setAudioBlob(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setRecording(true);
    } catch (error) {
      setError('Microphone access denied');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  };

  const processAudio = async () => {
    if (!audioBlob) return;

    setProcessing(true);
    const formData = new FormData();
    formData.append('audio', audioBlob, 'recording.wav');

    try {
      const response = await axios.post('/api/audio/process', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (response.data.success) {
        setFormData(prev => ({
          ...prev,
          ...response.data.qa_schema,
          qa_schema: response.data.qa_schema
        }));
        setSuccess('Audio processed successfully! Form auto-filled.');
      }
    } catch (error) {
      setError('Error processing audio');
    } finally {
      setProcessing(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const submitData = new FormData();
    
    submitData.append('title', formData.title);
    submitData.append('description', formData.description || '');
    submitData.append('animal_name', formData.animal_name || '');
    submitData.append('animal_type', formData.animal_type || '');
    submitData.append('qa_schema', JSON.stringify(formData.qa_schema));
    
    if (audioBlob) {
      submitData.append('audio', audioBlob, 'recording.wav');
    }
    
    images.forEach((image) => {
      submitData.append('images', image);
    });
    
    videos.forEach((video) => {
      submitData.append('videos', video);
    });

    try {
      await axios.post('/reports', submitData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setSuccess('Report submitted successfully!');
      setOpenForm(false);
      resetForm();
      fetchReports();
    } catch (error) {
      setError('Error submitting report');
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      animal_name: '',
      animal_type: '',
      qa_schema: {}
    });
    setAudioBlob(null);
    setImages([]);
    setVideos([]);
  };

  const handleSOS = async () => {
    try {
      await axios.post('/sos', {
        message: 'Emergency SOS from Zookeeper!',
        location: 'Field Location'
      });
      setSuccess('SOS alert sent successfully!');
    } catch (error) {
      setError('Error sending SOS alert');
    }
  };

  return (
    <Box sx={{ flexGrow: 1 }}>
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            Zookeeper Dashboard - {user?.full_name || user?.username}
          </Typography>
          <Button
            color="error"
            variant="contained"
            startIcon={<Emergency />}
            onClick={handleSOS}
            sx={{ mr: 2 }}
          >
            SOS
          </Button>
          <IconButton color="inherit" onClick={logout}>
            <Logout />
          </IconButton>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

        <Box sx={{ mb: 3 }}>
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => setOpenForm(true)}
          >
            Create New Report
          </Button>
        </Box>

        <Grid container spacing={3}>
          {reports.map((report) => (
            <Grid item xs={12} md={6} key={report.id}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    {report.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Animal: {report.animal_name} ({report.animal_type})
                  </Typography>
                  <Typography variant="body2" sx={{ mt: 1 }}>
                    {report.description}
                  </Typography>
                  <Chip
                    label={report.status}
                    color={report.status === 'pending' ? 'warning' : 'success'}
                    size="small"
                    sx={{ mt: 2 }}
                  />
                  <Typography variant="caption" display="block" sx={{ mt: 1 }}>
                    Created: {new Date(report.created_at).toLocaleString()}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>

      <Dialog open={openForm} onClose={() => setOpenForm(false)} maxWidth="md" fullWidth>
        <DialogTitle>Create Animal Report</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <Box sx={{ mb: 3 }}>
              <Typography variant="subtitle1" gutterBottom>
                Audio Recording (Hindi)
              </Typography>
              <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
                <Button
                  variant="contained"
                  startIcon={recording ? <Stop /> : <Mic />}
                  onClick={recording ? stopRecording : startRecording}
                  color={recording ? 'error' : 'primary'}
                >
                  {recording ? 'Stop Recording' : 'Record Audio'}
                </Button>
                {audioBlob && (
                  <Button
                    variant="outlined"
                    onClick={processAudio}
                    disabled={processing}
                  >
                    {processing ? <CircularProgress size={24} /> : 'Process Audio'}
                  </Button>
                )}
              </Box>
            </Box>

            <TextField
              fullWidth
              label="Report Title"
              name="title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              label="Animal Name"
              name="animal_name"
              value={formData.animal_name}
              onChange={(e) => setFormData({ ...formData, animal_name: e.target.value })}
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              label="Animal Type"
              name="animal_type"
              value={formData.animal_type}
              onChange={(e) => setFormData({ ...formData, animal_type: e.target.value })}
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              label="Description"
              name="description"
              multiline
              rows={4}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              sx={{ mb: 2 }}
            />

            <Box sx={{ mb: 2 }}>
              <Button
                variant="outlined"
                component="label"
                startIcon={<ImageIcon />}
                sx={{ mr: 2 }}
              >
                Upload Images
                <input
                  type="file"
                  hidden
                  multiple
                  accept="image/*"
                  onChange={(e) => setImages(Array.from(e.target.files))}
                />
              </Button>
              <Button
                variant="outlined"
                component="label"
                startIcon={<VideoLibrary />}
              >
                Upload Videos
                <input
                  type="file"
                  hidden
                  multiple
                  accept="video/*"
                  onChange={(e) => setVideos(Array.from(e.target.files))}
                />
              </Button>
            </Box>

            {images.length > 0 && (
              <Typography variant="caption">
                {images.length} image(s) selected
              </Typography>
            )}
            {videos.length > 0 && (
              <Typography variant="caption" display="block">
                {videos.length} video(s) selected
              </Typography>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenForm(false)}>Cancel</Button>
          <Button onClick={handleSubmit} variant="contained">
            Submit Report
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default ZookeeperDashboard;
