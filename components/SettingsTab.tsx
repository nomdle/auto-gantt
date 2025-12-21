import React from 'react';
import { Member, Role } from '../types';
import { Plus, Trash2, Bot, User } from 'lucide-react';

interface SettingsTabProps {
  members: Member[];
  setMembers: React.Dispatch<React.SetStateAction<Member[]>>;
  aiAgentUrl: string;
  setAiAgentUrl: (url: string) => void;
}

const SettingsTab: React.FC<SettingsTabProps> = ({
  members,
  setMembers,
  aiAgentUrl,
  setAiAgentUrl,
}) => {
  const addMember = () => {
    const newMember: Member = {
      id: crypto.randomUUID(),
      name: `Member ${members.length + 1}`,
      role: Role.ALL,
      capacity: 1.0,
    };
    setMembers([...members, newMember]);
  };

  const removeMember = (id: string) => {
    if (members.length <= 1) return; // Prevent deleting last member? Or allow empty.
    setMembers(members.filter((m) => m.id !== id));
  };

  const updateMember = (id: string, field: keyof Member, value: any) => {
    setMembers(
      members.map((m) => (m.id === id ? { ...m, [field]: value } : m))
    );
  };

  return (
    <div className="space-y-8 p-6 animate-fade-in">
      {/* Member Settings */}
      <section className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <User className="w-5 h-5 text-indigo-600" />
            担当者設定
          </h2>
        </div>

        <div className="space-y-4">
          {members.map((member, index) => (
            <div
              key={member.id}
              className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end p-4 bg-slate-50 rounded-md border border-slate-100"
            >
              <div className="md:col-span-4">
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  名前
                </label>
                <input
                  type="text"
                  value={member.name}
                  onChange={(e) => updateMember(member.id, 'name', e.target.value)}
                  className="w-full p-2 rounded border border-slate-300 bg-white text-slate-900 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  placeholder="担当者名"
                />
              </div>

              <div className="md:col-span-3">
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  担当分野
                </label>
                <select
                  value={member.role}
                  onChange={(e) => updateMember(member.id, 'role', e.target.value as Role)}
                  className="w-full p-2 rounded border border-slate-300 bg-white text-slate-900 focus:ring-2 focus:ring-indigo-500 outline-none"
                >
                  <option value={Role.ALL}>ALL</option>
                  <option value={Role.FE}>FE</option>
                  <option value={Role.BE}>BE</option>
                </select>
              </div>

              <div className="md:col-span-3">
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  稼働率 (0.1 - 1.0)
                </label>
                <input
                  type="number"
                  min="0.1"
                  max="1.0"
                  step="0.1"
                  value={member.capacity}
                  onChange={(e) =>
                    updateMember(member.id, 'capacity', parseFloat(e.target.value))
                  }
                  className="w-full p-2 rounded border border-slate-300 bg-white text-slate-900 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div className="md:col-span-2 flex justify-end">
                <button
                  onClick={() => removeMember(member.id)}
                  className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded transition-colors"
                  title="削除"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <button
          onClick={addMember}
          className="mt-4 flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-700 font-medium rounded hover:bg-indigo-100 transition-colors"
        >
          <Plus className="w-4 h-4" /> 担当者追加
        </button>
      </section>

      {/* AI Agent Settings */}
      <section className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
        <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2 mb-4">
          <Bot className="w-5 h-5 text-indigo-600" />
          AI Agent設定
        </h2>
        
        <div className="bg-blue-50 border-l-4 border-blue-500 p-4 mb-4 text-blue-800 text-sm">
          Addressが設定されている場合、スケジュール作成時にそのAI Agentを利用します。（例: LM Studioのlocal server URL）
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">
            Agent Address (URL)
          </label>
          <input
            type="text"
            value={aiAgentUrl}
            onChange={(e) => setAiAgentUrl(e.target.value)}
            className="w-full p-2 rounded border border-slate-300 bg-white text-slate-900 focus:ring-2 focus:ring-indigo-500 outline-none"
            placeholder="http://localhost:1234"
          />
        </div>
      </section>
    </div>
  );
};

export default SettingsTab;