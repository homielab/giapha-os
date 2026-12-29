'use client'

import {
  CloudIcon,
  HardDriveIcon,
  Trash2Icon,
  UnplugIcon
} from '@homielab/vui-react/icons'
import { ThemeToggle } from '@homielab/vui-react/theme-toggle'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useId, useState, type FormEvent } from 'react'

import LanguageSwitcher from '@/components/layout/LanguageSwitcher'
import LoadingComponent from '@/components/layout/LoadingComponent'
import { listCloudSources, type CloudSource } from '@/lib/app/cloudSources'
import {
  chooseTree,
  createTree,
  currentTree,
  keptFolder,
  listTrees,
  MAX_TREE_NAME,
  type Tree
} from '@/lib/app/trees'
import { useI18n } from '@/lib/i18n/useI18n'

import ForgetSourceDialog from './ForgetSourceDialog'
import RemoveTreeDialog from './RemoveTreeDialog'
import SourceComparison from './SourceComparison'
import SourceRow from './SourceRow'

/**
 * The app's start screen. On the first run it asks where the family tree will live; after
 * that it is "My family trees": the trees of this device and the family sites the app is
 * connected to. Open one, add one, delete a tree or disconnect a site.
 */
export default function StartScreen({ siteName }: { siteName: string }) {
  const { t } = useI18n()
  const router = useRouter()
  const nameId = useId()
  const [loaded, setLoaded] = useState<{
    trees: Tree[]
    folder: string | null
    sites: CloudSource[]
    current: string | null
  }>()
  const [loadFailed, setLoadFailed] = useState(false)
  const [name, setName] = useState('')
  const [creating, setCreating] = useState(false)
  const [createFailed, setCreateFailed] = useState(false)
  const [removing, setRemoving] = useState<Tree>()
  const [forgetting, setForgetting] = useState<CloudSource>()

  const load = useCallback(
    () =>
      Promise.all([listTrees(), keptFolder()]).then(
        ([trees, folder]) => {
          setLoadFailed(false)
          setLoaded({
            trees,
            folder,
            sites: listCloudSources(),
            current: currentTree()
          })
        },
        (error) => {
          console.error('Listing the family trees failed:', error)
          setLoadFailed(true)
        }
      ),
    []
  )
  useEffect(() => {
    void load()
  }, [load])

  const open = (tree: Pick<Tree, 'id'>) => {
    chooseTree(tree.id)
    router.push('/dashboard')
  }

  const create = async (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim() || creating) return
    setCreating(true)
    setCreateFailed(false)
    try {
      open(await createTree(name))
    } catch (error) {
      console.error('Creating a family tree failed:', error)
      setCreateFailed(true)
      setCreating(false)
    }
  }

  const nameOf = (tree: Tree) => tree.name || t('treeUntitled')
  const firstRun = loaded?.trees.length === 0 && loaded.sites.length === 0

  return (
    <div className='flex min-h-screen flex-col bg-canvas font-sans text-ink'>
      <header className='border-b border-line bg-raised'>
        <div className='mx-auto flex h-16 max-w-4xl items-center justify-between gap-3 px-4 sm:px-6'>
          <div className='flex min-w-0 items-center gap-3'>
            <div className='relative size-10 shrink-0 overflow-hidden rounded-lg'>
              <Image
                src='/icon.png'
                alt=''
                fill
                className='object-contain'
                sizes='40px'
              />
            </div>
            <span className='truncate font-display text-2xl font-semibold text-ink'>
              {siteName}
            </span>
          </div>
          <div className='flex shrink-0 items-center gap-2 sm:gap-3'>
            <LanguageSwitcher />
            <ThemeToggle
              data-size={undefined}
              toDarkLabel={t('themeToDark')}
              toLightLabel={t('themeToLight')}
            />
          </div>
        </div>
      </header>

      <main className='mx-auto w-full max-w-4xl flex-1 space-y-10 px-4 py-8 sm:px-6 sm:py-12'>
        {loadFailed ? (
          <div className='vui-alert' data-tone='danger' role='alert'>
            <p>{t('treesLoadFailed')}</p>
            <button
              type='button'
              onClick={() => void load()}
              className='vui-btn mt-3'
              data-variant='secondary'
              data-size='sm'>
              {t('tryAgain')}
            </button>
          </div>
        ) : !loaded ? (
          <LoadingComponent />
        ) : (
          <>
            {firstRun ? (
              <div>
                <h1 className='font-display text-title font-semibold text-ink'>
                  {t('startTitle')}
                </h1>
                <p className='mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted'>
                  {t('startText', { siteName })}
                </p>
              </div>
            ) : (
              <section className='space-y-4'>
                <div>
                  <h1 className='font-display text-title font-semibold text-ink'>
                    {t('myTreesTitle')}
                  </h1>
                  <p className='mt-2 text-sm leading-relaxed text-ink-muted'>
                    {t('myTreesHint')}
                  </p>
                </div>
                <ul className='space-y-3'>
                  {loaded.trees.map((tree) => (
                    <SourceRow
                      key={tree.id}
                      icon={<HardDriveIcon className='block size-5' />}
                      name={nameOf(tree)}
                      where={t('treeOnDevice')}
                      current={tree.id === loaded.current}
                      onOpen={() => open(tree)}
                      removeLabel={t('treeRemoveNamed', { name: nameOf(tree) })}
                      removeIcon={
                        <Trash2Icon className='size-4' aria-hidden='true' />
                      }
                      onRemove={() => setRemoving(tree)}
                    />
                  ))}
                  {loaded.sites.map((site) => (
                    <SourceRow
                      key={site.id}
                      icon={<CloudIcon className='block size-5' />}
                      name={site.name}
                      where={`${t('treeOnFamilySite')}: ${new URL(site.site).host}`}
                      current={site.id === loaded.current}
                      onOpen={() => open(site)}
                      removeLabel={t('sourceForgetNamed', { name: site.name })}
                      removeIcon={
                        <UnplugIcon className='size-4' aria-hidden='true' />
                      }
                      onRemove={() => setForgetting(site)}
                    />
                  ))}
                </ul>
                {loaded.folder && loaded.trees.length > 0 && (
                  <p className='text-sm leading-relaxed break-words text-ink-muted'>
                    {t('treesKeptIn', { folder: loaded.folder })}
                  </p>
                )}
              </section>
            )}

            <section className='space-y-4'>
              {!firstRun && (
                <h2 className='font-display text-lg font-semibold text-ink'>
                  {t('treesAddHeading')}
                </h2>
              )}
              <div className='grid gap-4 md:grid-cols-2'>
                <form onSubmit={create} className='vui-card space-y-4 p-5'>
                  <div>
                    <h3 className='flex items-center gap-2 text-base font-semibold text-ink'>
                      <HardDriveIcon
                        className='size-5 text-primary'
                        aria-hidden='true'
                      />
                      {t('sourceLocalTitle')}
                    </h3>
                    <p className='mt-2 text-sm leading-relaxed text-ink-muted'>
                      {t('sourceLocalText')}
                    </p>
                  </div>
                  <div className='vui-field'>
                    <label htmlFor={nameId} className='vui-label'>
                      {t('treeNameLabel')}
                    </label>
                    <input
                      id={nameId}
                      className='vui-input'
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      maxLength={MAX_TREE_NAME}
                      placeholder={t('treeNamePlaceholder')}
                      autoComplete='off'
                      required
                    />
                  </div>
                  {createFailed && (
                    <p className='vui-alert' data-tone='danger' role='alert'>
                      {t('treeCreateFailed')}
                    </p>
                  )}
                  <button
                    type='submit'
                    disabled={creating || !name.trim()}
                    className='vui-btn'
                    data-variant={firstRun ? 'primary' : 'secondary'}>
                    {creating ? t('processing') : t('treeCreate')}
                  </button>
                </form>

                <div className='vui-card flex flex-col items-start gap-4 p-5'>
                  <div>
                    <h3 className='flex items-center gap-2 text-base font-semibold text-ink'>
                      <CloudIcon
                        className='size-5 text-primary'
                        aria-hidden='true'
                      />
                      {t('sourceCloudTitle')}
                    </h3>
                    <p className='mt-2 text-sm leading-relaxed text-ink-muted'>
                      {t('sourceCloudText')}
                    </p>
                  </div>
                  <Link
                    href='/connect'
                    className='vui-btn mt-auto'
                    data-variant='secondary'>
                    {t('sourceConnect')}
                  </Link>
                </div>
              </div>
            </section>

            <SourceComparison />
          </>
        )}
      </main>

      {forgetting && (
        <ForgetSourceDialog
          source={forgetting}
          onClose={() => setForgetting(undefined)}
          onForgotten={() => {
            setForgetting(undefined)
            void load()
          }}
        />
      )}
      {removing && (
        <RemoveTreeDialog
          tree={removing}
          name={nameOf(removing)}
          onClose={() => setRemoving(undefined)}
          onRemoved={() => {
            setRemoving(undefined)
            void load()
          }}
        />
      )}
    </div>
  )
}
