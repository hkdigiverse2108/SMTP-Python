import React, { useState, useEffect } from 'react';
import { getList, create, update, remove } from '@/api/common';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable, Column } from '@/components/common/DataTable';
import { FormField } from '@/components/common/FormField';
import { Loader } from '@/components/common/Loader';
import { Badge } from '@/components/common/Badge';
import { Plus, Edit2, Trash2, Mail, Check } from 'lucide-react';
import { toast, Toaster } from 'sonner';

export function Content() {
  const [activeTab, setActiveTab] = useState<'banners' | 'faqs' | 'about' | 'inquiries'>('banners');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<any[]>([]);
  
  // Forms state
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  // Banner Form Inputs
  const [bannerUrl, setBannerUrl] = useState('');
  const [bannerTitle, setBannerTitle] = useState('');
  const [bannerOrder, setBannerOrder] = useState(0);

  // FAQ Form Inputs
  const [faqQ, setFaqQ] = useState('');
  const [faqA, setFaqA] = useState('');
  const [faqOrder, setFaqOrder] = useState(0);

  // About us text editor
  const [aboutContent, setAboutContent] = useState('');

  const fetchTabContent = () => {
    setLoading(true);
    let endpoint = '/content/banners';
    if (activeTab === 'faqs') endpoint = '/content/faqs';
    if (activeTab === 'about') endpoint = '/content/about';
    if (activeTab === 'inquiries') endpoint = '/content/contact';

    getList(endpoint)
      .then((res) => {
        if (activeTab === 'about') {
          setAboutContent(res.data.data.content || '');
        } else if (activeTab === 'inquiries') {
          setData(res.data.data.data || []);
        } else {
          setData(res.data.data);
        }
      })
      .catch((err) => toast.error('Failed to load content'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchTabContent();
  }, [activeTab]);

  const handleSaveAbout = async () => {
    try {
      await update('/content/about', '', { content: aboutContent });
      toast.success('About Us content saved successfully');
    } catch (e) {
      toast.error('Failed to save content');
    }
  };

  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = { imageUrl: bannerUrl, title: bannerTitle, order: bannerOrder };
    try {
      if (editId) {
        await update('/content/banners', editId, body);
        toast.success('Banner updated');
      } else {
        await create('/content/banners', body);
        toast.success('Banner added');
      }
      setShowForm(false);
      fetchTabContent();
    } catch (e) {
      toast.error('Save failed');
    }
  };

  const handleSaveFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = { question: faqQ, answer: faqA, order: faqOrder };
    try {
      if (editId) {
        await update('/content/faqs', editId, body);
        toast.success('FAQ updated');
      } else {
        await create('/content/faqs', body);
        toast.success('FAQ added');
      }
      setShowForm(false);
      fetchTabContent();
    } catch (e) {
      toast.error('Save failed');
    }
  };

  const handleDeleteBanner = async (id: string) => {
    try {
      await remove('/content/banners', id);
      toast.success('Banner removed');
      fetchTabContent();
    } catch (e) {
      toast.error('Delete failed');
    }
  };

  const handleDeleteFaq = async (id: string) => {
    try {
      await remove('/content/faqs', id);
      toast.success('FAQ removed');
      fetchTabContent();
    } catch (e) {
      toast.error('Delete failed');
    }
  };

  const handleMarkInquiryRead = async (id: string) => {
    try {
      await update(`/content/contact/${id}/read`, '', {});
      toast.success('Marked inquiry as read');
      fetchTabContent();
    } catch (e) {
      toast.error('Failed to mark read');
    }
  };

  return (
    <div className="space-y-6 text-left">
      <Toaster position="top-right" richColors />
      <PageHeader title="Website Content Manager" subtitle="Manage static text pages, homepage banners, FAQs, and read visitor submissions" />

      {/* Tabs list */}
      <div className="flex border-b border-slate-200 mb-6">
        {(['banners', 'faqs', 'about', 'inquiries'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => {
              setActiveTab(tab);
              setShowForm(false);
              setEditId(null);
            }}
            className={`px-6 py-2.5 font-bold text-sm border-b-2 transition-all ${
              activeTab === tab
                ? 'border-primary text-primary'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            {tab === 'banners' && 'Carousel Banners'}
            {tab === 'faqs' && 'FAQ Section'}
            {tab === 'about' && 'About Us Page'}
            {tab === 'inquiries' && 'Contact Inquiries'}
          </button>
        ))}
      </div>

      {loading ? (
        <Loader />
      ) : (
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs">
          {/* CAROUSEL BANNERS TAB */}
          {activeTab === 'banners' && (
            <div className="space-y-4">
              {!showForm ? (
                <>
                  <div className="flex justify-end">
                    <button
                      onClick={() => {
                        setEditId(null);
                        setBannerUrl('');
                        setBannerTitle('');
                        setBannerOrder(0);
                        setShowForm(true);
                      }}
                      className="inline-flex items-center rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-mid transition"
                    >
                      <Plus className="h-3.5 w-3.5 mr-1" /> Add Banner
                    </button>
                  </div>
                  <DataTable
                    columns={[
                      {
                        key: 'imageUrl',
                        header: 'Banner Image',
                        render: (row) => <img src={row.imageUrl} className="h-10 w-20 object-cover rounded-md border" />
                      },
                      { key: 'title', header: 'Title Tag' },
                      { key: 'order', header: 'Order' },
                      {
                        key: 'actions',
                        header: 'Actions',
                        render: (row) => (
                          <div className="flex space-x-2">
                            <button
                              onClick={() => {
                                setEditId(row.id);
                                setBannerUrl(row.imageUrl);
                                setBannerTitle(row.title || '');
                                setBannerOrder(row.order);
                                setShowForm(true);
                              }}
                              className="p-1 rounded-md text-slate-500 hover:bg-slate-100 transition"
                            >
                              <Edit2 className="h-4 w-4" />
                            </button>
                            <button onClick={() => handleDeleteBanner(row.id)} className="p-1 rounded-md text-danger hover:bg-danger-bg transition">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        )
                      }
                    ]}
                    data={data}
                    loading={false}
                  />
                </>
              ) : (
                <form onSubmit={handleSaveBanner} className="max-w-md space-y-4">
                  <h3 className="font-bold text-slate-900">{editId ? 'Edit Banner' : 'Create Banner'}</h3>
                  <FormField label="Image URL" required>
                    <input type="text" value={bannerUrl} onChange={(e) => setBannerUrl(e.target.value)} required className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
                  </FormField>
                  <FormField label="Title Title (Optional)">
                    <input type="text" value={bannerTitle} onChange={(e) => setBannerTitle(e.target.value)} className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
                  </FormField>
                  <FormField label="Display Order" required>
                    <input type="number" value={bannerOrder} onChange={(e) => setBannerOrder(Number(e.target.value))} className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
                  </FormField>
                  <div className="flex space-x-2">
                    <button type="submit" className="bg-primary text-white px-4 py-2 rounded-lg font-semibold text-sm">Save</button>
                    <button type="button" onClick={() => setShowForm(false)} className="border border-slate-200 px-4 py-2 rounded-lg font-semibold text-sm">Cancel</button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* FAQS TAB */}
          {activeTab === 'faqs' && (
            <div className="space-y-4">
              {!showForm ? (
                <>
                  <div className="flex justify-end">
                    <button
                      onClick={() => {
                        setEditId(null);
                        setFaqQ('');
                        setFaqA('');
                        setFaqOrder(0);
                        setShowForm(true);
                      }}
                      className="inline-flex items-center rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-mid transition"
                    >
                      <Plus className="h-3.5 w-3.5 mr-1" /> Add FAQ
                    </button>
                  </div>
                  <DataTable
                    columns={[
                      { key: 'question', header: 'Question' },
                      { key: 'answer', header: 'Answer Details' },
                      { key: 'order', header: 'Order' },
                      {
                        key: 'actions',
                        header: 'Actions',
                        render: (row) => (
                          <div className="flex space-x-2">
                            <button
                              onClick={() => {
                                setEditId(row.id);
                                setFaqQ(row.question);
                                setFaqA(row.answer);
                                setFaqOrder(row.order);
                                setShowForm(true);
                              }}
                              className="p-1 rounded-md text-slate-500 hover:bg-slate-100 transition"
                            >
                              <Edit2 className="h-4 w-4" />
                            </button>
                            <button onClick={() => handleDeleteFaq(row.id)} className="p-1 rounded-md text-danger hover:bg-danger-bg transition">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        )
                      }
                    ]}
                    data={data}
                    loading={false}
                  />
                </>
              ) : (
                <form onSubmit={handleSaveFaq} className="max-w-md space-y-4">
                  <h3 className="font-bold text-slate-900">{editId ? 'Edit FAQ' : 'Create FAQ'}</h3>
                  <FormField label="Question text" required>
                    <input type="text" value={faqQ} onChange={(e) => setFaqQ(e.target.value)} required className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
                  </FormField>
                  <FormField label="Answer text" required>
                    <textarea rows={4} value={faqA} onChange={(e) => setFaqA(e.target.value)} required className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
                  </FormField>
                  <FormField label="Display Order" required>
                    <input type="number" value={faqOrder} onChange={(e) => setFaqOrder(Number(e.target.value))} className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
                  </FormField>
                  <div className="flex space-x-2">
                    <button type="submit" className="bg-primary text-white px-4 py-2 rounded-lg font-semibold text-sm">Save</button>
                    <button type="button" onClick={() => setShowForm(false)} className="border border-slate-200 px-4 py-2 rounded-lg font-semibold text-sm">Cancel</button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* ABOUT US TAB */}
          {activeTab === 'about' && (
            <div className="space-y-4">
              <FormField label="About Us Description (Supports HTML/Rich Text)">
                <textarea
                  rows={10}
                  value={aboutContent}
                  onChange={(e) => setAboutContent(e.target.value)}
                  className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-mono"
                  placeholder="<p>Welcome to our Competitive Exam platform...</p>"
                />
              </FormField>
              <button
                onClick={handleSaveAbout}
                className="bg-primary text-white px-6 py-2 rounded-lg font-semibold text-sm hover:bg-primary-mid transition"
              >
                Save Page Content
              </button>
            </div>
          )}

          {/* CONTACT INQUIRIES TAB */}
          {activeTab === 'inquiries' && (
            <DataTable
              columns={[
                { key: 'name', header: 'Visitor Name' },
                { key: 'email', header: 'Email' },
                { key: 'phone', header: 'Phone' },
                { key: 'message', header: 'Message Details' },
                {
                  key: 'isRead',
                  header: 'Status',
                  render: (row) => row.isRead ? <Badge label="READ" variant="info" /> : <Badge label="NEW" variant="warning" />
                },
                {
                  key: 'actions',
                  header: 'Actions',
                  render: (row) => (
                    !row.isRead ? (
                      <button
                        onClick={() => handleMarkInquiryRead(row.id)}
                        className="p-1 rounded-md text-emerald-600 bg-emerald-50 hover:bg-emerald-100 transition"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                    ) : null
                  )
                }
              ]}
              data={data}
              loading={false}
            />
          )}
        </div>
      )}
    </div>
  );
}
