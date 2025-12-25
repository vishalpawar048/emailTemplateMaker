import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Trash2, Copy, Save, Mail, Edit3, Check, ChevronLeft, ChevronRight, Menu } from 'lucide-react';

const App = () => {
  const [templates, setTemplates] = useState(() => {
    const saved = localStorage.getItem('email_templates');
    return saved ? JSON.parse(saved) : [];
  });
  const [selectedTemplateId, setSelectedTemplateId] = useState(() => {
    const saved = localStorage.getItem('selected_template_id');
    return saved ? JSON.parse(saved) : null;
  });
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', subject: '', body: '' });
  const [placeholderValues, setPlaceholderValues] = useState({});
  const [copiedSubject, setCopiedSubject] = useState(false);
  const [copiedBody, setCopiedBody] = useState(false);
  const [copiedBoth, setCopiedBoth] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Save templates to localStorage
  useEffect(() => {
    localStorage.setItem('email_templates', JSON.stringify(templates));
  }, [templates]);

  // Save selected template ID to localStorage
  useEffect(() => {
    localStorage.setItem('selected_template_id', JSON.stringify(selectedTemplateId));
  }, [selectedTemplateId]);

  const selectedTemplate = useMemo(() => 
    templates.find(t => t.id === selectedTemplateId), 
    [templates, selectedTemplateId]
  );

  // Extract placeholders from subject and body
  const placeholders = useMemo(() => {
    if (!selectedTemplate) return [];
    const text = selectedTemplate.subject + ' ' + selectedTemplate.body;
    const regex = /{{(.*?)}}/g;
    const matches = Array.from(text.matchAll(regex));
    return [...new Set(matches.map(m => m[1].trim()))];
  }, [selectedTemplate]);

  const handleAddTemplate = () => {
    const newTemplate = {
      id: Date.now(),
      name: 'New Template',
      subject: 'Subject for {{name}}',
      body: 'Hi {{name}},\n\nThis is a template.\n\nBest regards,\nMe'
    };
    setTemplates([...templates, newTemplate]);
    setSelectedTemplateId(newTemplate.id);
    setIsEditing(true);
    setEditForm(newTemplate);
  };

  const handleSaveTemplate = () => {
    setTemplates(templates.map(t => t.id === selectedTemplateId ? { ...editForm, id: t.id } : t));
    setIsEditing(false);
  };

  const handleDeleteTemplate = (id) => {
    setTemplates(templates.filter(t => t.id !== id));
    if (selectedTemplateId === id) setSelectedTemplateId(null);
  };

  const handleEditClick = () => {
    if (selectedTemplate) {
      setEditForm({ ...selectedTemplate });
      setIsEditing(true);
    }
  };

  const handlePlaceholderChange = (name, value) => {
    setPlaceholderValues(prev => ({ ...prev, [name]: value }));
  };

  const fillTemplate = (text) => {
    if (!text) return '';
    let result = text;
    placeholders.forEach(p => {
      const val = placeholderValues[p] !== undefined ? placeholderValues[p] : `{{${p}}}`;
      // Match {{p}} with optional spaces around p
      const regex = new RegExp(`{{\\s*${p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*}}`, 'g');
      result = result.replace(regex, val);
    });
    return result;
  };

  const convertToHtml = (text) => {
    if (!text) return '';
    // 1. Escape HTML special characters
    let html = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');

    // 2. Convert **bold** to <b>bold</b>
    html = html.replace(/\*\*(.*?)\*\*/g, '<b>$1</b>');

    // 3. Convert [[text|url]] to <a href="url">text</a>
    html = html.replace(/\[\[(.*?)\|(.*?)\]\]/g, '<a href="$2" style="color: #2563eb; text-decoration: underline;">$1</a>');

    // 4. Convert newlines to <br>
    html = html.replace(/\n/g, '<br>');

    return html;
  };

  const renderFormattedText = (text) => {
    if (!text) return null;

    // Regex to match **bold**, {{placeholder}}, or [[text|url]]
    const regex = /(\*\*.*?\*\*|{{\s*.*?\s*}}|\[\[.*?\|.*?\]\])/g;
    const parts = text.split(regex);

    return parts.map((part, i) => {
      if (!part) return null;

      // Handle bold: **text**
      if (part.startsWith('**') && part.endsWith('**')) {
        const inner = part.slice(2, -2);
        return <strong key={i} className="font-bold text-gray-900">{renderFormattedText(inner)}</strong>;
      }

      // Handle placeholder: {{name}}
      if (part.startsWith('{{') && part.endsWith('}}')) {
        const pName = part.replace(/{{\s*|\s*}}/g, '');
        const val = placeholderValues[pName];
        return (
          <span key={i} className={`px-1 rounded font-bold ${val ? 'bg-blue-100 text-blue-700' : 'bg-yellow-100 text-yellow-700 underline decoration-dotted'}`}>
            {val || part}
          </span>
        );
      }

      // Handle link: [[text|url]]
      if (part.startsWith('[[') && part.endsWith(']]')) {
        const content = part.slice(2, -2);
        const [linkText, url] = content.split('|');
        return (
          <a key={i} href={url} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline hover:text-blue-800">
            {renderFormattedText(linkText)}
          </a>
        );
      }

      return part;
    });
  };

  const copyToClipboard = async (plainText, htmlText, type) => {
    try {
      // Use ClipboardItem for HTML support if available
      if (navigator.clipboard && window.ClipboardItem) {
        const data = {
          'text/plain': new Blob([plainText], { type: 'text/plain' })
        };
        if (htmlText) {
          data['text/html'] = new Blob([htmlText], { type: 'text/html' });
        }
        await navigator.clipboard.write([new ClipboardItem(data)]);
      } else {
        await navigator.clipboard.writeText(plainText);
      }

      if (type === 'subject') {
        setCopiedSubject(true);
        setTimeout(() => setCopiedSubject(false), 2000);
      } else if (type === 'body') {
        setCopiedBody(true);
        setTimeout(() => setCopiedBody(false), 2000);
      } else if (type === 'both') {
        setCopiedBoth(true);
        setTimeout(() => setCopiedBoth(false), 2000);
      }
    } catch (err) {
      console.error('Failed to copy: ', err);
      // Fallback to plain text only
      try {
        await navigator.clipboard.writeText(plainText);
      } catch (e) {}
    }
  };

  const filledSubject = selectedTemplate ? fillTemplate(selectedTemplate.subject) : '';
  const filledBody = selectedTemplate ? fillTemplate(selectedTemplate.body) : '';

  return (
    <div className="flex h-screen w-full bg-gray-50 text-gray-900 overflow-hidden relative">
      {/* Sidebar Toggle (Floating when collapsed) */}
      {isSidebarCollapsed && (
        <button 
          onClick={() => setIsSidebarCollapsed(false)}
          className="absolute top-4 left-4 z-50 p-2 bg-white border border-gray-200 rounded-md shadow-md hover:bg-gray-50 transition-all text-blue-600"
          title="Show Templates"
        >
          <Menu className="w-5 h-5" />
        </button>
      )}

      {/* Sidebar */}
      <div className={`bg-white border-r border-gray-200 flex flex-col transition-all duration-300 ease-in-out ${isSidebarCollapsed ? 'w-0 overflow-hidden opacity-0' : 'w-72 opacity-100'}`}>
        <div className="p-4 border-b border-gray-200 flex justify-between items-center whitespace-nowrap">
          <div className="flex items-center gap-2">
            <Mail className="w-5 h-5 text-blue-600" />
            <h1 className="font-bold text-xl">Templates</h1>
          </div>
          <div className="flex items-center gap-1">
            <button 
              onClick={handleAddTemplate}
              className="p-1.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
              title="Add Template"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button 
              onClick={() => setIsSidebarCollapsed(true)}
              className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-md transition-colors"
              title="Collapse Sidebar"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          {templates.length === 0 ? (
            <div className="text-center py-10 text-gray-400">No templates yet</div>
          ) : (
            templates.map(template => (
              <div 
                key={template.id}
                onClick={() => {
                  setSelectedTemplateId(template.id);
                  setIsEditing(false);
                  setPlaceholderValues({});
                }}
                className={`group flex items-center justify-between p-3 mb-1 rounded-lg cursor-pointer transition-all ${
                  selectedTemplateId === template.id 
                    ? 'bg-blue-50 text-blue-700' 
                    : 'hover:bg-gray-100'
                }`}
              >
                <div className="truncate font-medium flex-1">{template.name}</div>
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteTemplate(template.id);
                  }}
                  className="p-1 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {selectedTemplate ? (
          <div className="flex-1 flex overflow-hidden">
            {/* Template Preview/Form */}
            <div className="flex-1 p-6 overflow-y-auto border-r border-gray-200 bg-white">
              {isEditing ? (
                <div className="space-y-4 max-w-2xl mx-auto">
                  <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-bold">Edit Template</h2>
                    <button 
                      onClick={handleSaveTemplate}
                      className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                    >
                      <Save className="w-4 h-4" /> Save Template
                    </button>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Template Name</label>
                    <input 
                      type="text" 
                      value={editForm.name}
                      onChange={(e) => setEditForm({...editForm, name: e.target.value})}
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Subject</label>
                    <input 
                      type="text" 
                      value={editForm.subject}
                      onChange={(e) => setEditForm({...editForm, subject: e.target.value})}
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 outline-none font-mono text-sm"
                      placeholder="e.g. Welcome {{name}}!"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Body</label>
                    <textarea 
                      rows="12"
                      value={editForm.body}
                      onChange={(e) => setEditForm({...editForm, body: e.target.value})}
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 outline-none font-mono text-sm"
                      placeholder="Email body with {{placeholders}}..."
                    />
                  </div>
                </div>
              ) : (
                <div className="max-w-3xl mx-auto space-y-6">
                  <div className="flex justify-between items-center border-b pb-4">
                    <div>
                      <h2 className="text-2xl font-bold">{selectedTemplate.name}</h2>
                      <p className="text-sm text-gray-500">Preview and fill placeholders</p>
                    </div>
                    <button 
                      onClick={handleEditClick}
                      className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <Edit3 className="w-4 h-4" /> Edit Template
                    </button>
                  </div>

                  <div className="space-y-4">
                    <div className="p-4 bg-gray-50 rounded-lg border border-gray-200 relative group">
                      <div className="text-xs font-bold text-gray-400 uppercase mb-1">Subject</div>
                      <div className="text-lg font-medium pr-10">
                        {renderFormattedText(selectedTemplate.subject)}
                      </div>
                      <button 
                        onClick={() => {
                          const plain = filledSubject
                            .replace(/\*\*(.*?)\*\*/g, '$1')
                            .replace(/\[\[(.*?)\|(.*?)\]\]/g, '$1 ($2)');
                          const html = convertToHtml(filledSubject);
                          copyToClipboard(plain, html, 'subject');
                        }}
                        className="absolute top-4 right-4 p-2 bg-white border border-gray-200 rounded-md hover:bg-blue-50 hover:text-blue-600 transition-all shadow-sm"
                        title="Copy Subject"
                      >
                        {copiedSubject ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>

                    <div className="p-4 bg-gray-50 rounded-lg border border-gray-200 relative group min-h-[300px]">
                      <div className="text-xs font-bold text-gray-400 uppercase mb-1">Body</div>
                      <div className="whitespace-pre-wrap pr-10 text-gray-700">
                        {renderFormattedText(selectedTemplate.body)}
                      </div>
                      <button 
                        onClick={() => {
                          const plain = filledBody
                            .replace(/\*\*(.*?)\*\*/g, '$1')
                            .replace(/\[\[(.*?)\|(.*?)\]\]/g, '$1 ($2)');
                          const html = convertToHtml(filledBody);
                          copyToClipboard(plain, html, 'body');
                        }}
                        className="absolute top-4 right-4 p-2 bg-white border border-gray-200 rounded-md hover:bg-blue-50 hover:text-blue-600 transition-all shadow-sm"
                        title="Copy Body"
                      >
                        {copiedBody ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>

                    <div className="flex gap-4">
                      <button 
                         onClick={() => {
                           const stripMarkup = (t) => t
                             .replace(/\*\*(.*?)\*\*/g, '$1')
                             .replace(/\[\[(.*?)\|(.*?)\]\]/g, '$1 ($2)');
                           
                           const plainSubject = stripMarkup(filledSubject);
                           const plainBody = stripMarkup(filledBody);
                           const htmlSubject = convertToHtml(filledSubject);
                           const htmlBody = convertToHtml(filledBody);
                           
                           const plainAll = `Subject: ${plainSubject}\n\n${plainBody}`;
                           const htmlAll = `<b>Subject:</b> ${htmlSubject}<br><br>${htmlBody}`;
                           
                           copyToClipboard(plainAll, htmlAll, 'both');
                         }}
                         className={`flex-1 py-3 rounded-xl font-bold shadow-lg transition-all flex items-center justify-center gap-2 ${
                           copiedBoth ? 'bg-green-600 text-white shadow-green-200' : 'bg-blue-600 text-white shadow-blue-200 hover:bg-blue-700'
                         }`}
                      >
                        {copiedBoth ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
                        {copiedBoth ? 'Copied Everything!' : 'Copy Both'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Placeholder Inputs */}
            {!isEditing && (
              <div className="w-80 p-6 bg-gray-50 border-l border-gray-200 overflow-y-auto">
                <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                  <Edit3 className="w-4 h-4" /> Fill Values
                </h3>
                {placeholders.length === 0 ? (
                  <p className="text-sm text-gray-500 bg-white p-4 rounded-lg border border-gray-100">
                    No placeholders found. Use <code>{`{{name}}`}</code> syntax in your template.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {placeholders.map(placeholder => (
                      <div key={placeholder}>
                        <label className="block text-sm font-semibold text-gray-700 mb-1 capitalize">
                          {placeholder.replace(/_/g, ' ')}
                        </label>
                        <input 
                          type="text" 
                          placeholder={`Enter ${placeholder}...`}
                          value={placeholderValues[placeholder] || ''}
                          onChange={(e) => handlePlaceholderChange(placeholder, e.target.value)}
                          className="w-full p-2 bg-white border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                      </div>
                    ))}
                    <button 
                      onClick={() => setPlaceholderValues({})}
                      className="w-full py-2 text-sm text-gray-500 hover:text-gray-700 underline"
                    >
                      Clear All
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-400 p-10 text-center">
            <Mail className="w-20 h-20 mb-4 opacity-10" />
            <h2 className="text-2xl font-bold text-gray-500">Welcome to Email Template Maker</h2>
            <p className="max-w-md mt-2">
              Select a template from the sidebar or create a new one to get started. 
              Use <code>{`{{placeholder}}`}</code> in your templates to create dynamic fields.
            </p>
            <button 
              onClick={handleAddTemplate}
              className="mt-6 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
            >
              <Plus className="w-5 h-5" /> Create Your First Template
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default App;

