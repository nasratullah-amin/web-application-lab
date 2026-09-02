import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  FileCode2,
  Play,
  Search,
  Filter,
  ShieldCheck,
  ShieldAlert,
  Zap,
  Info,
  Layers,
} from 'lucide-react';
import { api } from '../../lib/api';
import { SecurityTest } from '../../types/frontend';
import { useProjects } from '../../context/ProjectContext';
import { Card, CardHeader, CardBody } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { SeverityBadge } from '../../components/ui/Badge';
import { ExecuteTestModal } from './ExecuteTestModal';
import { SkeletonCard } from '../../components/feedback/LoadingSkeleton';
import { EmptyState } from '../../components/feedback/EmptyState';
import { Alert } from '../../components/ui/Alert';

export function SecurityTestCatalogPage() {
  const [searchParams] = useSearchParams();
  const defaultTargetId = searchParams.get('targetId') || undefined;
  const { activeProject } = useProjects();
  const navigate = useNavigate();

  const [tests, setTests] = useState<SecurityTest[]>([]);
  const [categories, setCategories] = useState<Record<string, { code: string; name: string; description: string }>>({});
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal
  const [activeTestToExecute, setActiveTestToExecute] = useState<SecurityTest | null>(null);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.securityTests.list(),
      api.securityTests.getCategories().catch(() => ({ categories: {} })),
    ])
      .then(([testsRes, catRes]) => {
        setTests(testsRes.tests || []);
        setCategories(catRes.categories || {});
      })
      .catch((err) => setError(err.message || 'Failed to load test catalog'))
      .finally(() => setLoading(false));
  }, []);

  // Filter tests
  const filteredTests = tests.filter((test) => {
    const matchesCategory =
      selectedCategory === 'ALL' || test.category.toLowerCase() === selectedCategory.toLowerCase();
    const q = searchQuery.toLowerCase().trim();
    const matchesQuery =
      !q ||
      test.name.toLowerCase().includes(q) ||
      test.wstgId.toLowerCase().includes(q) ||
      test.description.toLowerCase().includes(q) ||
      test.category.toLowerCase().includes(q);

    return matchesCategory && matchesQuery;
  });

  const categoryList = Object.entries(categories).map(([code, meta]) => ({
    code,
    name: meta.name,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              WSTG Security Test Catalog
            </h1>
            <span className="px-2 py-0.5 text-xs font-mono rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              OWASP v4.2 Standard
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Automated, safe verification probes mapped to OWASP Web Security Testing Guide controls.
          </p>
        </div>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}

      {!activeProject && (
        <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 text-xs text-amber-800 dark:text-amber-300 flex items-center justify-between">
          <span>You must have an active project selected to execute security tests.</span>
          <Button variant="outline" size="sm" onClick={() => navigate('/projects')}>
            Select Project
          </Button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tests by name, WSTG identifier (e.g., WSTG-CONF-08), or keyword..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
          />
        </div>

        <div className="sm:w-64">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
          >
            <option value="ALL">All Categories</option>
            {categoryList.map((cat) => (
              <option key={cat.code} value={cat.name}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tests Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : filteredTests.length === 0 ? (
        <EmptyState
          icon={<FileCode2 className="w-8 h-8" />}
          title="No Security Tests Match Your Query"
          description="Try broadening your category filter or clearing the search terms."
          actionLabel="Clear Filters"
          onAction={() => {
            setSelectedCategory('ALL');
            setSearchQuery('');
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTests.map((test) => (
            <Card
              key={test.id}
              className="flex flex-col justify-between hover:border-slate-300 dark:hover:border-slate-700 transition-all"
            >
              <CardBody className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                      {test.wstgId}
                    </span>
                    <SeverityBadge severity={test.defaultSeverity} />
                  </div>

                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
                    {test.name}
                  </h3>

                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-3 leading-relaxed">
                    {test.description}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 text-[10px] font-mono rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {test.executionPolicy}
                    </span>
                  </div>

                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setActiveTestToExecute(test)}
                    disabled={!activeProject}
                    icon={<Play className="w-3.5 h-3.5" />}
                    className="text-xs py-1 px-3"
                  >
                    Run Test
                  </Button>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}

      {/* Execution Modal */}
      <ExecuteTestModal
        test={activeTestToExecute}
        defaultTargetId={defaultTargetId}
        isOpen={!!activeTestToExecute}
        onClose={() => setActiveTestToExecute(null)}
      />
    </div>
  );
}
