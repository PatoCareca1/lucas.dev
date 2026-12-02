import React from 'react';
import { useParams, Link, Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { ArrowLeft, Server, Target, Award, Code2, ExternalLink, Github } from 'lucide-react';
import { findProjectKey } from '../data/projects';

const asList = (value: unknown): string[] =>
    Array.isArray(value) ? (value as string[]) : [];

// Página estática: os dados vêm das traduções do frontend (projects.<key>), sem backend.
const ProjectDetails: React.FC = () => {
    const { slug } = useParams<{ slug: string }>();
    const { t } = useTranslation();
    const projectKey = findProjectKey(slug);

    if (!projectKey) {
        return <Navigate to="/projects" replace />;
    }

    const base = `projects.${projectKey}`;
    const impact = asList(t(`${base}.impact`, { returnObjects: true }));
    const techStack = asList(t(`${base}.tech_stack`, { returnObjects: true }));
    const siteUrl = t(`${base}.site_url`, { defaultValue: '' });
    const repoUrl = t(`${base}.repo_url`, { defaultValue: '' });
    const linkLabel = t(`${base}.link_label`, { defaultValue: t('projects.visit_site') });
    const linkClass = 'inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-manjaro-green/40 text-gray-700 dark:text-gray-300 font-semibold text-sm hover:bg-manjaro-green/10 transition-colors';

    return (
        <div className="min-h-[calc(100vh-8rem)] py-12 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
            <Link
                to="/projects"
                className="inline-flex items-center text-sm text-gray-600 dark:text-gray-400 hover:text-manjaro-green mb-8 transition-colors"
            >
                <ArrowLeft size={16} className="mr-2" />
                {t('projects.back')}
            </Link>

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
            >
                <h1 className="text-4xl sm:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-manjaro-green to-teal-600 dark:to-teal-400 mb-6">
                    {t(`${base}.title`)}
                </h1>
                <p className="text-xl text-gray-700 dark:text-gray-300 mb-8 border-l-4 border-manjaro-green pl-4">
                    {t(`${base}.short_desc`)}
                </p>

                {(siteUrl || repoUrl) && (
                    <div className="flex flex-wrap gap-3 mb-12">
                        {siteUrl && (
                            <a href={siteUrl} target="_blank" rel="noopener noreferrer" className={linkClass}>
                                <ExternalLink size={16} />
                                {linkLabel}
                            </a>
                        )}
                        {repoUrl && (
                            <a href={repoUrl} target="_blank" rel="noopener noreferrer" className={linkClass}>
                                <Github size={16} />
                                {t('projects.view_source')}
                            </a>
                        )}
                    </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
                    <div className="col-span-1 md:col-span-2 space-y-12">
                        <section>
                            <div className="flex items-center gap-3 mb-4">
                                <Target className="text-orange-500" size={28} />
                                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{t('projects.sections.challenge')}</h2>
                            </div>
                            <p className="text-gray-600 dark:text-gray-400 leading-relaxed text-lg">
                                {t(`${base}.challenge`)}
                            </p>
                        </section>

                        <section>
                            <div className="flex items-center gap-3 mb-4">
                                <Server className="text-blue-500" size={28} />
                                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{t('projects.sections.solution')}</h2>
                            </div>
                            <p className="text-gray-600 dark:text-gray-400 leading-relaxed text-lg">
                                {t(`${base}.solution`)}
                            </p>
                        </section>

                        {impact.length > 0 && (
                            <section>
                                <div className="flex items-center gap-3 mb-4">
                                    <Award className="text-yellow-500" size={28} />
                                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{t('projects.sections.impact')}</h2>
                                </div>
                                <ul className="space-y-3">
                                    {impact.map((item, idx) => (
                                        <li key={idx} className="flex items-start gap-2 text-gray-600 dark:text-gray-400 text-lg">
                                            <span className="text-manjaro-green mt-1">✓</span>
                                            {item}
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        )}
                    </div>

                    <div className="col-span-1">
                        <div className="bg-gray-50 dark:bg-gray-800/50 p-6 rounded-2xl border border-gray-100 dark:border-gray-700">
                            <div className="flex items-center gap-2 mb-6">
                                <Code2 className="text-manjaro-green" size={20} />
                                <h3 className="text-lg font-bold text-gray-900 dark:text-white">{t('projects.sections.tech_stack')}</h3>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {techStack.map((tech, idx) => (
                                    <span
                                        key={idx}
                                        className="px-3 py-1 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-full text-sm text-gray-700 dark:text-gray-300 shadow-sm"
                                    >
                                        {tech}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

export default ProjectDetails;
