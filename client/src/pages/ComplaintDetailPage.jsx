import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { ThumbsUp, MessageSquare, MapPin, Send, Upload } from 'lucide-react';
import * as complaintsApi from '../api/complaints';
import * as commentsApi from '../api/comments';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Spinner from '../components/ui/Spinner';
import { PriorityBadge, SeverityBadge, StatusBadge } from '../components/PriorityBadge';
import StatusTimeline from '../components/StatusTimeline';
import ComplaintMap from '../components/maps/ComplaintMap';
import { formatDate, timeAgo } from '../utils/format';
import { COMPLAINT_STATUSES, STATUS_LABELS } from '../utils/constants';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../components/ui/Toast';

export default function ComplaintDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { socket } = useSocket();
  const toast = useToast();

  const [complaint, setComplaint] = useState(null);
  const [history, setHistory] = useState([]);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [upvoted, setUpvoted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [statusUpdate, setStatusUpdate] = useState('');
  const [remarks, setRemarks] = useState('');
  const [updating, setUpdating] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoadError(null);
      const [detail, commentsRes] = await Promise.all([
        complaintsApi.getComplaintById(id),
        commentsApi.getComments(id),
      ]);
      setComplaint(detail.complaint);
      setHistory(detail.history);
      setComments(commentsRes.comments);
      setStatusUpdate(detail.complaint.status);
    } catch (err) {
      setLoadError(err.response?.data?.message || 'Failed to load complaint details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  // Initialize upvoted state from server data
  useEffect(() => {
    if (complaint && user?._id) {
      const alreadyUpvoted = complaint.upvotedBy?.some(
        id => id?.toString() === user._id?.toString()
      ) || false;
      setUpvoted(alreadyUpvoted);
    }
  }, [complaint?._id, user?._id]);

  useEffect(() => {
    if (!socket) return;
    const onStatus = (payload) => {
      if (String(payload.complaintId) === String(id)) load();
    };
    const onComment = (payload) => {
      if (String(payload.complaintId) === String(id)) setComments((c) => [...c, payload.comment]);
    };
    const onUpvote = (payload) => {
      if (String(payload.complaintId) === String(id)) {
        setComplaint((c) => c && { ...c, upvoteCount: payload.upvoteCount, priority: payload.priority });
      }
    };
    socket.on('complaint:statusUpdated', onStatus);
    socket.on('complaint:commented', onComment);
    socket.on('complaint:upvoted', onUpvote);
    return () => {
      socket.off('complaint:statusUpdated', onStatus);
      socket.off('complaint:commented', onComment);
      socket.off('complaint:upvoted', onUpvote);
    };
  }, [socket, id, load]);

  if (loading) {
    return <div className="flex justify-center py-24"><Spinner size={28} className="text-ink-500" /></div>;
  }
  if (loadError || !complaint) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <p className="text-sm text-red-600 mb-3">{loadError || 'Complaint not found.'}</p>
        <button onClick={() => { setLoading(true); load(); }} className="text-xs text-marigold-600 underline">Retry</button>
      </div>
    );
  }

  const isOwner = user?.role === 'citizen' && String(complaint.reportedBy?._id) === String(user._id);
  const isAssignedAuthority = user?.role === 'authority' && String(complaint.assignedAuthority?._id) === String(user._id);
  const canUpdateStatus = user?.role === 'admin' || isAssignedAuthority;

  const handleUpvote = async () => {
    try {
      const res = await complaintsApi.upvote(complaint._id);
      setComplaint((c) => ({ ...c, upvoteCount: res.upvoteCount, priority: res.priority }));
      setUpvoted(true);
    } catch (err) {
      toast(err.response?.data?.message || 'Could not upvote.', 'error');
    }
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    const res = await commentsApi.postComment(complaint._id, commentText);
    setComments((c) => [...c, res.comment]);
    setCommentText('');
  };

  const handleStatusUpdate = async () => {
    setUpdating(true);
    try {
      const res = await complaintsApi.updateStatus(complaint._id, { status: statusUpdate, remarks });
      setComplaint(res.complaint);
      setRemarks('');
      toast('Status updated.', 'success');
      load();
    } catch (err) {
      toast(err.response?.data?.message || 'Could not update status.', 'error');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex items-start justify-between gap-4 mb-6 flex-wrap">
        <div>
          <p className="text-sm text-ink-500 mono">{complaint.complaintId}</p>
          <h1 className="font-display text-3xl text-ink-950">{complaint.category}</h1>
        </div>
        <div className="flex gap-2 items-center">
          <StatusBadge status={complaint.status} />
          <PriorityBadge priority={complaint.priority} />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          <Card className="overflow-hidden">
            <img
              src={complaint.image}
              alt={complaint.category}
              className="w-full h-72 object-cover"
              onError={(event) => {
                event.currentTarget.onerror = null;
                const category = complaint.category.toLowerCase();
                const fallback =
                  category.includes('pothole') || category.includes('road damage') ? 'pothole'
                    : category.includes('garbage') || category.includes('dump') ? 'garbage'
                      : category.includes('water') || category.includes('leak') ? 'leak'
                        : category.includes('streetlight') || category.includes('street light') ? 'streetlight'
                          : 'garbage';
                event.currentTarget.src = `/uploads/demo-${fallback}.svg`;
              }}
            />
            <div className="p-5 space-y-4">
              <div>
                <p className="text-xs uppercase tracking-wide text-ink-500 mb-1">Description</p>
                <p className="text-sm text-ink-800">{complaint.description}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs uppercase tracking-wide text-ink-500 mb-1">AI Confidence</p>
                  <p className="text-sm text-ink-800">{Math.round(complaint.confidence * 100)}% ({complaint.aiSource})</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-ink-500 mb-1">Severity</p>
                  <SeverityBadge severity={complaint.severity} />
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-ink-500 mb-1">Department</p>
                  <p className="text-sm text-ink-800">{complaint.department?.name || 'Unassigned'}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-ink-500 mb-1">Assigned Authority</p>
                  <p className="text-sm text-ink-800">{complaint.assignedAuthority?.name || 'Unassigned'}</p>
                </div>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-ink-500 mb-1">Priority Reason</p>
                <p className="text-sm text-ink-600 italic">{complaint.priorityReason}</p>
              </div>
              {complaint.resolutionImage && (
                <div>
                  <p className="text-xs uppercase tracking-wide text-ink-500 mb-1">Resolution</p>
                  <img src={complaint.resolutionImage} alt="Resolved" className="w-full h-40 object-cover rounded-md mb-2" />
                  <p className="text-sm text-ink-800">{complaint.resolutionNote}</p>
                </div>
              )}
            </div>
          </Card>

          <Card className="p-5">
            <p className="text-xs uppercase tracking-wide text-ink-500 mb-2 flex items-center gap-1"><MapPin size={13} /> Location</p>
            <p className="text-sm text-ink-800 mb-1">{complaint.address}</p>
            <p className="text-sm text-ink-800 mb-3">
              {complaint.ward} • {complaint.constituency}
              {complaint.boundarySource === 'demo' && <span className="text-ink-400"> (demo boundary data)</span>}
            </p>
            <ComplaintMap complaints={[complaint]} height="260px" />
          </Card>

          <Card className="p-5">
            <p className="font-medium text-ink-900 mb-4 flex items-center gap-1.5"><MessageSquare size={16} /> Comments ({comments.length})</p>
            <div className="space-y-3 mb-4 max-h-64 overflow-y-auto">
              {comments.map((c) => (
                <div key={c._id} className="text-sm">
                  <span className="font-medium text-ink-900">{c.userId?.name}</span>{' '}
                  <span className="text-xs text-ink-400">({c.userId?.role}) • {timeAgo(c.createdAt)}</span>
                  <p className="text-ink-700">{c.message}</p>
                </div>
              ))}
              {comments.length === 0 && <p className="text-sm text-ink-400">No comments yet.</p>}
            </div>
            <form onSubmit={handleComment} className="flex gap-2">
              <input
                value={commentText} onChange={(e) => setCommentText(e.target.value)}
                placeholder="Add a comment..."
                className="flex-1 border border-paper-300 rounded-md px-3 py-2 text-sm"
              />
              <Button type="submit" size="sm" variant="outline"><Send size={14} /></Button>
            </form>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-5">
            <button
              onClick={handleUpvote}
              disabled={upvoted}
              className="w-full flex items-center justify-center gap-2 border border-paper-300 rounded-md py-2.5 text-sm font-medium hover:bg-paper-200 disabled:opacity-60"
            >
              <ThumbsUp size={15} /> Upvote ({complaint.upvoteCount})
            </button>
          </Card>

          <Card className="p-5">
            <p className="font-medium text-ink-900 mb-4">Status Timeline</p>
            <StatusTimeline currentStatus={complaint.status} history={history} />
          </Card>

          {canUpdateStatus && (
            <Card className="p-5">
              <p className="font-medium text-ink-900 mb-3">Update Status</p>
              <select
                value={statusUpdate}
                onChange={(e) => setStatusUpdate(e.target.value)}
                className="w-full border border-paper-300 rounded-md px-3 py-2 text-sm bg-white mb-3"
              >
                {COMPLAINT_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
              </select>
              <textarea
                value={remarks} onChange={(e) => setRemarks(e.target.value)}
                placeholder="Remarks (optional)"
                rows={2}
                className="w-full border border-paper-300 rounded-md px-3 py-2 text-sm mb-3"
              />
              <Button variant="accent" className="w-full" onClick={handleStatusUpdate} disabled={updating}>
                {updating ? <Spinner size={15} /> : 'Update Status'}
              </Button>
            </Card>
          )}

          <Card className="p-5 text-xs text-ink-500 space-y-1">
            <p>Reported by {complaint.reportedBy?.name}</p>
            <p>Created {formatDate(complaint.createdAt)}</p>
            {complaint.resolvedAt && <p>Resolved {formatDate(complaint.resolvedAt)}</p>}
          </Card>
        </div>
      </div>
    </div>
  );
}
