'use client';

import { useState, useEffect, useCallback, useRef, memo } from 'react';
import { motion } from 'framer-motion';
import {
  MessageSquare,
  Send,
  Paperclip,
  X,
  User,
  Plus,
  Reply,
  Download,
} from 'lucide-react';
import type { Profile } from '@/lib/types';
import { readMessageSendResult, UNKNOWN_SEND_NOTICE } from '@/lib/message-send-result';

interface Conversation {
  id: string;
  subject: string;
  created_at: string;
  updated_at: string;
  created_by: string;
  last_message: {
    content: string;
    created_at: string;
    sender: {
      full_name: string | null;
      email: string;
    } | null;
  } | null;
  unread_count: number;
}

interface Message {
  id: string;
  content: string;
  created_at: string;
  read_at: string | null;
  parent_message_id: string | null;
  sender_id: string;
  profiles: {
    full_name: string | null;
    email: string;
  };
  message_attachments: Array<{
    id: string;
    file_name: string;
    file_url: string;
    file_size: number;
    mime_type: string;
  }>;
  parent_message?: {
    id: string;
    content: string;
    sender_id: string;
    created_at: string;
    profiles: {
      full_name: string | null;
      email: string;
    };
  } | null;
}

interface ConversationDetail {
  id: string;
  subject: string;
  created_at: string;
  created_by: string;
  conversation_participants: Array<{
    profile_id: string;
    profiles: {
      full_name: string | null;
      email: string;
    };
  }>;
}

interface Props {
  profile: Profile;
  allProfiles: Array<{
    id: string;
    full_name: string | null;
    email: string;
    role: string;
    company: string | null;
  }>;
  initialConversations?: Array<{
    id: string;
    subject: string;
    created_at: string;
    updated_at: string;
    created_by: string;
    last_message: {
      content: string;
      created_at: string;
      sender: {
        full_name: string | null;
        email: string;
      } | null;
    } | null;
    unread_count: number;
  }>;
}

export default memo(function MessagesPage({ profile, allProfiles, initialConversations = [] }: Props) {
  const [conversations, setConversations] = useState<Conversation[]>(initialConversations);
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null);
  const [conversationDetail, setConversationDetail] = useState<ConversationDetail | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [attachments, setAttachments] = useState<File[]>([]);
  const [showNewConversation, setShowNewConversation] = useState(false);
  const [newRecipient, setNewRecipient] = useState('');
  const [newSubject, setNewSubject] = useState('');
  const [newConversationMessage, setNewConversationMessage] = useState('');
  const [newConversationFiles, setNewConversationFiles] = useState<File[]>([]);
  const [newConversationNotice, setNewConversationNotice] = useState('');
  const newStartFence = useRef<'idle' | 'pending' | 'uncertain'>('idle');
  const [newStartState, setNewStartState] = useState<'idle' | 'pending' | 'uncertain'>('idle');
  const [loading, setLoading] = useState(initialConversations.length === 0);
  const [loadError, setLoadError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendNotice, setSendNotice] = useState('');
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);

  const selectedRef = useRef<string | null>(null);
  const detailRequest = useRef(0);
  const sendInProgress = useRef(false);
  const drafts = useRef(new Map<string, { text: string; files: File[]; reply: Message | null }>());
  const [detailError, setDetailError] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(initialConversations.length === 20);
  const nextOffset = useRef(initialConversations.length);
  const listRequest = useRef(0);
  const pageSize = 50;

  const selectConversation = (id: string) => {
    const former = selectedRef.current;
    if (sendInProgress.current || former === id) return;
    if (former) drafts.current.set(former, { text: newMessage, files: attachments, reply: replyingTo });
    const draft = drafts.current.get(id);
    selectedRef.current = id;
    detailRequest.current++;
    setSelectedConversation(id);
    setConversationDetail(null);
    setMessages([]);
    setDetailError(false);
    setSendNotice('');
    setNewMessage(draft?.text ?? '');
    setAttachments(draft?.files ?? []);
    setReplyingTo(draft?.reply ?? null);
  };

  const isAdmin = profile.role === 'admin';

  const fetchConversations = useCallback(async (more = false) => {
    const request = ++listRequest.current;
    const offset = more ? nextOffset.current : 0;
    const limit = more ? pageSize : Math.max(pageSize, nextOffset.current);
    const previousCount = nextOffset.current;
    setRefreshing(!more);
    setLoadingMore(more);
    try {
      // The API caps one page at 100. Refresh the first page without dropping
      // already loaded rows if the user has paged beyond that cap.
      const size = Math.min(limit, 100);
      const url = size === pageSize && offset === 0 ? '/api/messages' : `/api/messages?limit=${size}&offset=${offset}`;
      const response = await fetch(url, { cache: 'no-store' });
      if (!response.ok) throw new Error('Conversation source unavailable');
      const data = await response.json();
      if (!Array.isArray(data?.conversations)) throw new Error('Invalid conversation response');
      if (request !== listRequest.current) return;

      const rows = data.conversations as Conversation[];
      const keepLoadedTail = !more && previousCount > size && rows.length === size;
      setConversations((previous) => {
        if (!more && !keepLoadedTail) return rows;
        const byId = new Map(previous.map((row) => [row.id, row]));
        for (const row of rows) byId.set(row.id, row);
        return [...byId.values()].sort((a, b) => b.updated_at.localeCompare(a.updated_at));
      });
      if (!keepLoadedTail) {
        nextOffset.current = offset + rows.length;
        setHasMore(rows.length === size);
      }
      setLoadError('');
    } catch (error) {
      if (request !== listRequest.current) return;
      console.error('Failed to fetch conversations:', error);
      setLoadError('Gesprekken konden niet worden geladen. Probeer opnieuw.');
    } finally {
      if (request === listRequest.current) {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    }
  }, []);

  const fetchConversation = useCallback(async (conversationId: string) => {
    if (selectedRef.current !== conversationId) return false;
    const request = ++detailRequest.current;
    const isCurrent = () => selectedRef.current === conversationId && detailRequest.current === request;
    setDetailError(false);
    try {
      const response = await fetch(`/api/messages/conversation/${conversationId}`, { cache: 'no-store' });
      if (!response.ok) throw new Error('Conversation unavailable');
      const data = await response.json();
      if (data?.conversation?.id !== conversationId || !Array.isArray(data.messages)) {
        throw new Error('Invalid conversation detail');
      }
      if (!isCurrent()) return false;
      setConversationDetail(data.conversation);
      setMessages(data.messages.map((msg: Message) => ({
        ...msg,
        message_attachments: msg.message_attachments || [],
        parent_message: msg.parent_message || null,
      })));
      return true;
    } catch (error) {
      if (isCurrent()) {
        console.error('Failed to fetch conversation:', error);
        setDetailError(true);
      }
      return false;
    }
  }, []);

  useEffect(() => {
    if (initialConversations.length === 0) {
      fetchConversations();
    }
  }, [initialConversations.length, fetchConversations]);

  useEffect(() => {
    if (selectedConversation) {
      fetchConversation(selectedConversation).then((loaded) => {
        if (loaded) void fetchConversations();
      });
    }
  }, [selectedConversation, fetchConversation, fetchConversations]);

  const sendMessage = async () => {
    if (sendInProgress.current || !selectedConversation || selectedRef.current !== selectedConversation ||
        conversationDetail?.id !== selectedConversation || detailError || (!newMessage.trim() && attachments.length === 0)) return;
    sendInProgress.current = true;

    const messageContent = newMessage.trim();
    const messageAttachments = [...attachments];

    // Optimistic UI update
    const optimisticMessage: Message = {
      id: `temp-${Date.now()}`,
      content: messageContent,
      created_at: new Date().toISOString(),
      read_at: null,
      parent_message_id: replyingTo?.id || null,
      sender_id: profile.id,
      profiles: {
        full_name: profile.full_name,
        email: profile.email,
      },
      message_attachments: messageAttachments.map((file, index) => ({
        id: `temp-attachment-${Date.now()}-${index}`,
        file_name: file.name,
        file_url: '#',
        file_size: file.size,
        mime_type: file.type,
      })),
    };

    // Add optimistic message to UI immediately
    setMessages(prev => [...prev, optimisticMessage]);
    setNewMessage('');
    setAttachments([]);
    setReplyingTo(null);
    setSendNotice('');
    setSending(true);

    try {
      const formData = new FormData();
      formData.append('conversation_id', selectedConversation);
      formData.append('content', messageContent);
      if (replyingTo) {
        formData.append('parent_message_id', replyingTo.id);
      }
      messageAttachments.forEach((file) => {
        formData.append('files', file);
      });

      const response = await fetch('/api/messages/send', {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });

      const result = await readMessageSendResult(response);
      setSendNotice(result.notice);
      if (result.created) {
        // Refresh data in background
        await fetchConversation(selectedConversation);
        await fetchConversations();
      } else {
        // Remove optimistic message on error
        setMessages(prev => prev.filter(msg => msg.id !== optimisticMessage.id));
        if (result.retrySafe) {
          setNewMessage(messageContent);
          setAttachments(messageAttachments);
          if (replyingTo) setReplyingTo(replyingTo);
        } else {
          await fetchConversation(selectedConversation);
        }
      }
    } catch (error) {
      console.error('Failed to send message:', error);
      // Remove optimistic message on error
      setMessages(prev => prev.filter(msg => msg.id !== optimisticMessage.id));
      setSendNotice(UNKNOWN_SEND_NOTICE);
      // The server may have committed before the connection failed. Never replay.
      await fetchConversation(selectedConversation);
    } finally {
      sendInProgress.current = false;
      setSending(false);
    }
  };

  const startNewConversation = async () => {
    // Ref guards re-entry before React has committed the disabled button.
    if (newStartFence.current !== 'idle') return;
    if (!newRecipient || !newConversationMessage.trim()) return;
    newStartFence.current = 'pending';
    setNewStartState('pending');
    setNewConversationNotice('');
    const markUncertain = () => {
      newStartFence.current = 'uncertain';
      setNewStartState('uncertain');
      setNewConversationNotice('De start van dit gesprek kon niet worden bevestigd. Je concept blijft bewaard. Verstuur niet opnieuw: het eerste bericht kan al zijn aangekomen. Controleer de gesprekken of neem contact op voor bevestiging.');
    };
    try {
      const response = await fetch('/api/messages/new', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipientId: newRecipient,
          subject: newSubject,
          message: newConversationMessage,
        }),
      });
      // Current handler rejects validation/auth or rolls back the atomic RPC.
      // All other outcomes are uncertain; absence of HTTP success is not no-commit proof.
      if ([400, 401, 403].includes(response.status)) {
        newStartFence.current = 'idle';
        setNewStartState('idle');
        setNewConversationNotice('Gesprek niet gestart. Controleer je invoer, ontvanger en aanmelding voordat je opnieuw probeert.');
        return;
      }
      if (!response.ok) { markUncertain(); return; }
      const data = await response.json();
      const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!data || typeof data !== 'object' || Array.isArray(data) ||
          'error' in data || ('created' in data && data.created !== true) ||
          ('outcome' in data && data.outcome !== 'created') ||
          typeof data.conversationId !== 'string' || !uuid.test(data.conversationId) ||
          !data.message || typeof data.message !== 'object' || Array.isArray(data.message) ||
          typeof data.message.id !== 'string' || !uuid.test(data.message.id) ||
          data.message.conversation_id !== data.conversationId ||
          data.message.sender_id !== profile.id ||
          data.message.content !== newConversationMessage) {
        markUncertain(); return;
      }
      // Send files as a follow-up message if any were attached
      if (newConversationFiles.length > 0) {
        const formData = new FormData();
        formData.append('conversation_id', data.conversationId);
        formData.append('content', '📎 Bijlage(n)');
        newConversationFiles.forEach((file) => formData.append('files', file));
        await fetch('/api/messages/send', { method: 'POST', credentials: 'include', body: formData });
      }

      newStartFence.current = 'idle';
      setNewStartState('idle');
      setShowNewConversation(false);
      setNewRecipient('');
      setNewSubject('');
      setNewConversationMessage('');
      setNewConversationFiles([]);
      if (!selectedRef.current) selectConversation(data.conversationId);
      await fetchConversations();
    } catch (error) {
      console.error('Failed to confirm conversation:', error);
      markUncertain();
    }
  };

  const getOtherParticipants = (
    participants: ConversationDetail['conversation_participants']
  ) => {
    return participants.filter((p) => p.profile_id !== profile.id);
  };

  // Group profiles for the dropdown
  const adminProfiles = allProfiles.filter((p) => p.role === 'admin');
  const otherProfiles = allProfiles.filter((p) => p.role !== 'admin');

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="text-center"
        >
          <div className="mb-4 text-6xl">💬</div>
          <h3 className="mb-2 text-xl font-semibold text-slate-800">Berichten Laden...</h3>
          <p className="text-slate-500">Even geduld terwijl we je berichten ophalen</p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8">
      {sendNotice && <p role="status" className="mb-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{sendNotice}</p>}

      {/* Page header */}
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-1">
          Dashboard
        </p>
        <h1 className="text-3xl font-bold text-slate-900">Berichten</h1>
      </div>

      {/* ── Messages Interface ──────────────────────────────────────────── */}
      <div>
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="overflow-hidden bg-white shadow-xl rounded-2xl"
          >
            <div className="flex flex-col lg:flex-row" style={{ minHeight: '600px' }}>

              {/* ── Sidebar ─────────────────────────────────────────────── */}
              <div className="flex w-full shrink-0 flex-col border-b lg:border-b-0 lg:border-r lg:w-80 border-slate-200 bg-slate-50">
                <div className="p-6 bg-white border-b border-slate-200">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold text-slate-800">Gesprekken</h2>
                    <motion.button
                      onClick={() => setShowNewConversation(!showNewConversation)}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className={`p-3 transition-all duration-200 rounded-xl shadow-lg ${
                        showNewConversation
                          ? 'bg-slate-200 text-slate-600'
                          : 'text-white bg-blue-600 hover:bg-blue-700'
                      }`}
                      title={showNewConversation ? 'Annuleren' : 'Nieuw gesprek'}
                    >
                      {showNewConversation ? <X className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
                    </motion.button>
                  </div>
                </div>

                {/* new conversation form */}
                {showNewConversation && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="bg-white border-b border-slate-200"
                  >
                    <div className="p-6 space-y-4">
                      <h3 className="text-lg font-semibold text-slate-800">Nieuw Gesprek</h3>

                      {/* Recipient */}
                      <div>
                        <label className="block mb-2 text-sm font-medium text-slate-700">
                          Ontvanger
                        </label>
                        <select
                          value={newRecipient}
                          disabled={newStartState !== 'idle'}
                          onChange={(e) => setNewRecipient(e.target.value)}
                          className="w-full p-3 transition-all duration-200 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent text-slate-800"
                        >
                          <option value="">Selecteer ontvanger</option>

                          {isAdmin ? (
                            // Admins: grouped list — admins first, then everyone else
                            <>
                              {adminProfiles.length > 0 && (
                                <optgroup label="Admins">
                                  {adminProfiles.map((p) => (
                                    <option key={p.id} value={p.id}>
                                      {p.full_name || p.email}
                                    </option>
                                  ))}
                                </optgroup>
                              )}
                              {otherProfiles.length > 0 && (
                                <optgroup label="Gebruikers">
                                  {otherProfiles.map((p) => (
                                    <option key={p.id} value={p.id}>
                                      {p.full_name || p.email}
                                    </option>
                                  ))}
                                </optgroup>
                              )}
                            </>
                          ) : (
                            // Regular users: admins + same-company users (already filtered server-side)
                            <>
                              {adminProfiles.length > 0 && (
                                <optgroup label="Admins">
                                  {adminProfiles.map((p) => (
                                    <option key={p.id} value={p.id}>
                                      {p.full_name || p.email}
                                    </option>
                                  ))}
                                </optgroup>
                              )}
                              {otherProfiles.length > 0 && (
                                <optgroup label="Collega's">
                                  {otherProfiles.map((p) => (
                                    <option key={p.id} value={p.id}>
                                      {p.full_name || p.email}
                                    </option>
                                  ))}
                                </optgroup>
                              )}
                            </>
                          )}
                        </select>
                      </div>

                      {/* Subject */}
                      <div>
                        <label className="block mb-2 text-sm font-medium text-slate-700">
                          Onderwerp{' '}
                          <span className="font-normal text-slate-400">(optioneel)</span>
                        </label>
                        <input
                          type="text"
                          value={newSubject}
                          disabled={newStartState !== 'idle'}
                          onChange={(e) => setNewSubject(e.target.value)}
                          placeholder="Gespreksonderwerp"
                          className="w-full p-3 transition-all duration-200 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent text-slate-800 placeholder:text-slate-400"
                        />
                      </div>

                      {/* Message */}
                      <div>
                        <label className="block mb-2 text-sm font-medium text-slate-700">
                          Bericht <span className="text-blue-500">*</span>
                        </label>
                        <textarea
                          value={newConversationMessage}
                          disabled={newStartState !== 'idle'}
                          onChange={(e) => setNewConversationMessage(e.target.value)}
                          placeholder="Typ je eerste bericht..."
                          className="w-full p-3 transition-all duration-200 border resize-none border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent text-slate-800 placeholder:text-slate-400"
                          rows={3}
                        />
                      </div>

                      {/* File attachments for new conversation */}
                      <div>
                        <label className="block mb-2 text-sm font-medium text-slate-700">
                          Bijlagen{' '}
                          <span className="font-normal text-slate-400">(optioneel)</span>
                        </label>
                        <div className="flex items-center gap-3">
                          <input
                            type="file"
                            multiple
                            onChange={(e) =>
                              setNewConversationFiles(Array.from(e.target.files || []))
                            }
                            className="hidden"
                            id="new-conv-file-upload"
                            disabled={newStartState !== 'idle'}
                          />
                          <label
                            htmlFor="new-conv-file-upload"
                            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium transition-all duration-200 border cursor-pointer text-slate-600 border-slate-200 rounded-xl hover:bg-slate-50 hover:border-blue-300"
                          >
                            <Paperclip className="w-4 h-4" />
                            Bestand toevoegen
                          </label>
                          {newConversationFiles.length > 0 && (
                            <span className="text-xs text-blue-600">
                              {newConversationFiles.length} bestand(en) geselecteerd
                            </span>
                          )}
                        </div>

                        {/* File preview */}
                        {newConversationFiles.length > 0 && (
                          <div className="flex flex-wrap gap-2 mt-2">
                            {newConversationFiles.map((file, index) => (
                              <div
                                key={index}
                                className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-100"
                              >
                                <Paperclip className="w-3 h-3 text-slate-500" />
                                <span className="text-xs truncate text-slate-700 max-w-24">
                                  {file.name}
                                </span>
                                <button
                                  disabled={newStartState !== 'idle'}
                                  onClick={() =>
                                    setNewConversationFiles(
                                      newConversationFiles.filter((_, i) => i !== index)
                                    )
                                  }
                                  className="transition-colors text-slate-400 hover:text-slate-700"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {newConversationNotice && (
                        <p role="status" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{newConversationNotice}</p>
                      )}
                      <div className="flex gap-3">
                        <motion.button
                          onClick={() => {
                            setShowNewConversation(false);
                            if (newStartFence.current !== 'idle') return;
                            setNewConversationNotice('');
                            setNewRecipient('');
                            setNewSubject('');
                            setNewConversationMessage('');
                            setNewConversationFiles([]);
                          }}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          className="flex-1 px-4 py-2 font-semibold transition-all duration-200 text-slate-700 bg-slate-100 rounded-xl hover:bg-slate-200"
                        >
                          Annuleren
                        </motion.button>
                        <motion.button
                          onClick={startNewConversation}
                          disabled={newStartState !== 'idle' || !newRecipient || !newConversationMessage.trim()}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          className="flex-1 px-4 py-2 font-semibold text-white transition-all duration-200 bg-blue-600 rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Start Gesprek
                        </motion.button>
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* conversation list */}
                {loadError && (
                  <div role="alert" className="p-4 text-sm text-red-700 bg-red-50">
                    <p>{loadError}</p>
                    <button type="button" onClick={() => void fetchConversations()} disabled={refreshing}
                      className="mt-2 font-semibold underline disabled:opacity-50">
                      {refreshing ? 'Opnieuw laden...' : 'Opnieuw proberen'}
                    </button>
                  </div>
                )}
                <div className="flex-1 overflow-y-auto">
                  {conversations.length === 0 ? (!loadError && (
                    <div className="p-8 text-center">
                      <MessageSquare className="w-16 h-16 mx-auto mb-4 text-slate-300" />
                      <p className="mb-2 text-slate-500">Geen gesprekken gevonden</p>
                      <p className="text-sm text-slate-400">
                        Start een nieuw gesprek om te beginnen
                      </p>
                    </div>
                  )) : (
                    conversations.map((conversation) => (
                      <motion.button
                        key={conversation.id}
                        onClick={() => selectConversation(conversation.id)}
                        disabled={sending}
                        whileHover={{ backgroundColor: 'rgba(59,130,246,0.05)' }}
                        className={`w-full p-4 text-left border-b border-slate-100 transition-colors ${
                          selectedConversation === conversation.id
                            ? 'bg-blue-50 border-r-4 border-r-blue-500'
                            : ''
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <p className="mb-1 text-sm font-semibold truncate text-slate-800">
                              {conversation.subject || 'Geen onderwerp'}
                            </p>
                            {conversation.last_message && conversation.last_message.sender && (
                              <p className="mb-2 text-sm truncate text-slate-500">
                                {conversation.last_message.sender.full_name ||
                                  conversation.last_message.sender.email}
                                : {conversation.last_message.content}
                              </p>
                            )}
                            <p className="text-xs text-slate-400">
                              {new Date(conversation.updated_at).toLocaleDateString('nl-NL')}
                            </p>
                          </div>
                          {conversation.unread_count > 0 && (
                            <span className="inline-flex items-center justify-center w-6 h-6 text-xs font-bold text-white bg-blue-500 rounded-full shadow-sm">
                              {conversation.unread_count}
                            </span>
                          )}
                        </div>
                      </motion.button>
                    ))
                  )}
                  {hasMore && (
                    <button type="button" onClick={() => void fetchConversations(true)}
                      disabled={loadingMore || refreshing}
                      className="w-full px-4 py-3 text-sm font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-50">
                      {loadingMore ? 'Gesprekken laden…' : 'Meer gesprekken laden'}
                    </button>
                  )}
                </div>
              </div>

              {/* ── Main Message Area ────────────────────────────────────── */}
              <div className="flex min-w-0 flex-col flex-1">
                {selectedConversation && detailError ? (
                  <div role="alert" className="m-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">
                    <p>Dit gesprek kon niet worden geladen.</p>
                    <button type="button" className="mt-2 font-semibold underline"
                      onClick={() => void fetchConversation(selectedConversation).then((loaded) => { if (loaded) void fetchConversations(); })}>
                      Opnieuw proberen
                    </button>
                  </div>
                ) : selectedConversation && conversationDetail?.id === selectedConversation ? (
                  <>
                    {/* conversation header */}
                    <div className="p-6 bg-white border-b border-slate-200">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-xl font-bold text-slate-800">
                            {conversationDetail.subject || 'Gesprek'}
                          </h3>
                          <p className="mt-1 text-sm text-slate-500">
                            Met{' '}
                            {getOtherParticipants(conversationDetail.conversation_participants)
                              .map((p) => p.profiles.full_name || p.profiles.email)
                              .join(', ')}
                          </p>
                        </div>
                        <div className="text-xs text-slate-400">
                          Gestart op{' '}
                          {new Date(conversationDetail.created_at).toLocaleDateString('nl-NL')}
                        </div>
                      </div>
                    </div>

                    {/* message list */}
                    <div className="flex-1 p-6 space-y-4 overflow-y-auto">
                      {messages.map((message) => (
                        <motion.div
                          key={message.id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          className={`flex ${
                            message.sender_id === profile.id ? 'justify-end' : 'justify-start'
                          }`}
                        >
                          <div className="max-w-md lg:max-w-lg">
                            <div
                              className={`p-4 rounded-2xl shadow-sm ${
                                message.sender_id === profile.id
                                  ? 'bg-blue-600 text-white'
                                  : 'bg-white border border-slate-200 text-slate-800'
                              }`}
                            >
                              <div className="flex items-center gap-2 mb-2">
                                <User
                                  className={`h-4 w-4 ${
                                    message.sender_id === profile.id
                                      ? 'text-blue-200'
                                      : 'text-slate-400'
                                  }`}
                                />
                                <span
                                  className={`text-xs font-medium ${
                                    message.sender_id === profile.id
                                      ? 'text-blue-100'
                                      : 'text-slate-500'
                                  }`}
                                >
                                  {message.profiles.full_name || message.profiles.email}
                                </span>
                                <span
                                  className={`text-xs ${
                                    message.sender_id === profile.id
                                      ? 'text-blue-200'
                                      : 'text-slate-400'
                                  }`}
                                >
                                  {new Date(message.created_at).toLocaleTimeString('nl-NL', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </span>
                              </div>
                              
                              {/* quoted/parent message */}
                              {message.parent_message && (
                                <div
                                  className={`mb-2 p-2 border-l-4 rounded text-xs ${
                                    message.sender_id === profile.id
                                      ? 'bg-blue-600/30 border-blue-300 text-blue-50'
                                      : 'bg-slate-100 border-slate-400 text-slate-700'
                                  }`}
                                >
                                  <p className="mb-1 font-medium">
                                    {message.parent_message.profiles.full_name || message.parent_message.profiles.email}:
                                  </p>
                                  <p className="opacity-90 line-clamp-2">{message.parent_message.content}</p>
                                </div>
                              )}
                              
                              <p className="text-sm leading-relaxed">{message.content}</p>

                              {/* attachments */}
                              {message.message_attachments?.length > 0 && (
                                <div className="mt-3 space-y-2">
                                  {message.message_attachments.map((att) => (
                                      <a
                                      key={att.id}
                                      href={att.file_url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                                        message.sender_id === profile.id
                                          ? 'bg-blue-600/50 hover:bg-blue-600/70 text-blue-100'
                                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                                      }`}
                                    >
                                      <Download className="w-4 h-4" />
                                      <span className="truncate max-w-32">{att.file_name}</span>
                                      <span className="text-xs opacity-75">
                                        ({(att.file_size / 1024).toFixed(1)} KB)
                                      </span>
                                    </a>
                                  ))}
                                </div>
                              )}
                            </div>

                            <button
                              onClick={() => setReplyingTo(message)}
                              className="flex items-center gap-1 mt-1 text-xs transition-colors text-slate-400 hover:text-slate-600"
                            >
                              <Reply className="w-3 h-3" />
                              Reageer
                            </button>
                          </div>
                        </motion.div>
                      ))}
                    </div>

                    {/* reply indicator */}
                    {replyingTo && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="px-6 py-3 border-t border-blue-200 bg-blue-50"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Reply className="w-4 h-4 text-blue-500" />
                            <span className="text-sm text-blue-700">
                              Reageren op{' '}
                              {replyingTo.profiles.full_name || replyingTo.profiles.email}:
                            </span>
                            <span className="max-w-xs text-sm text-blue-600 truncate">
                              &quot;{replyingTo.content}&quot;
                            </span>
                          </div>
                          <button
                            onClick={() => setReplyingTo(null)}
                            className="text-blue-400 transition-colors hover:text-blue-700"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </motion.div>
                    )}

                    {/* message input */}
                    <div className="p-6 bg-white border-t border-slate-200">
                      <div className="flex gap-3">
                        <textarea
                          value={newMessage}
                          onChange={(e) => setNewMessage(e.target.value)}
                          placeholder="Typ je bericht..."
                          className="min-w-0 flex-1 p-4 transition-all duration-200 border resize-none border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent text-slate-800 placeholder:text-slate-400"
                          rows={3}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault();
                              sendMessage();
                            }
                          }}
                        />
                        <div className="flex flex-col gap-2">
                          <input
                            type="file"
                            multiple
                            onChange={(e) =>
                              setAttachments(Array.from(e.target.files || []))
                            }
                            className="hidden"
                            id="file-upload"
                          />
                          <label
                            htmlFor="file-upload"
                            className="p-3 transition-colors cursor-pointer text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100"
                            title="Bijlage toevoegen"
                          >
                            <Paperclip className="w-5 h-5" />
                          </label>
                          <motion.button
                            onClick={sendMessage}
                            disabled={
                              sending || (!newMessage.trim() && attachments.length === 0)
                            }
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            className="p-3 text-white transition-all duration-200 bg-blue-600 rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <Send className="w-5 h-5" />
                          </motion.button>
                        </div>
                      </div>

                      {/* attachment preview */}
                      {attachments.length > 0 && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="flex flex-wrap gap-2 mt-4"
                        >
                          {attachments.map((file, index) => (
                            <motion.div
                              key={index}
                              initial={{ opacity: 0, scale: 0.8 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.8 }}
                              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-100"
                            >
                              <Paperclip className="w-4 h-4 text-slate-500" />
                              <span className="text-sm truncate text-slate-700 max-w-32">
                                {file.name}
                              </span>
                              <button
                                onClick={() =>
                                  setAttachments(attachments.filter((_, i) => i !== index))
                                }
                                className="transition-colors text-slate-500 hover:text-slate-700"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </motion.div>
                          ))}
                        </motion.div>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="flex items-center justify-center flex-1">
                    {selectedConversation ? <p role="status" className="text-sm text-slate-500">Gesprek laden…</p> : <motion.div
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.5 }}
                      className="max-w-md text-center"
                    >
                      <MessageSquare className="w-16 h-16 mx-auto mb-4 text-slate-300" />
                      <h3 className="mb-2 text-lg font-semibold text-slate-800">
                        Selecteer een gesprek
                      </h3>
                      <p className="text-slate-500">
                        Kies een gesprek uit de zijbalk om berichten te bekijken, of start
                        een nieuw gesprek via de{' '}
                        <button
                          onClick={() => setShowNewConversation(true)}
                          className="font-semibold text-blue-500 underline underline-offset-2 hover:text-blue-700"
                        >
                          + knop
                        </button>
                        .
                      </p>
                    </motion.div>}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
      </div>
    </div>
  );
});