window.__ModuleLoader__.load({
  id: 'dsh-steam-sentry',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const API = '/dsh-steam-sentry/api'

    const page = { padding: '24px', maxWidth: '760px', display: 'grid', gap: '16px' }
    const row = { display: 'grid', gridTemplateColumns: '200px 1fr', alignItems: 'center', gap: '16px' }
    const labelStyle = { color: 'var(--dsw-alias-label-primary)', fontSize: '13px' }
    const hintStyle = { color: 'var(--dsw-alias-label-secondary)', fontSize: '12px', marginTop: '3px', lineHeight: 1.5 }
    const sectionStyle = {
      border: '1px solid var(--dsw-alias-border-l1)',
      borderRadius: '12px',
      padding: '16px',
      display: 'grid',
      gap: '14px',
      background: 'var(--dsw-alias-bg-layer-1, transparent)',
    }
    const inputStyle = {
      background: 'var(--dsw-alias-bg-layer-2)',
      color: 'var(--dsw-alias-label-primary)',
      border: '1px solid var(--dsw-alias-border-l1)',
      borderRadius: '8px',
      padding: '6px 8px',
      fontSize: '13px',
      width: '100%',
      boxSizing: 'border-box',
    }
    const primaryButton = {
      background: '#1f6beb',
      color: '#ffffff',
      border: '1px solid #1f6beb',
      borderRadius: '8px',
      padding: '8px 18px',
      fontSize: '13px',
      fontWeight: 600,
      cursor: 'pointer',
    }
    const secondaryButton = {
      background: 'transparent',
      color: 'var(--dsw-alias-label-primary)',
      border: '1px solid var(--dsw-alias-border-l1)',
      borderRadius: '8px',
      padding: '8px 16px',
      fontSize: '13px',
      cursor: 'pointer',
    }
    const subtleButton = {
      background: 'transparent',
      color: 'var(--dsw-alias-label-secondary)',
      border: '1px solid var(--dsw-alias-border-l1)',
      borderRadius: '8px',
      padding: '5px 12px',
      fontSize: '12px',
      cursor: 'pointer',
    }

    const SEVERITY = {
      high: { color: '#d9333f', bg: 'rgba(217,51,63,0.12)', label: '高危' },
      medium: { color: '#c98217', bg: 'rgba(201,130,23,0.14)', label: '注意' },
      clean: { color: '#1f8f4e', bg: 'rgba(31,143,78,0.12)', label: '已检查' },
    }

    const MIN_NOTIFY_LABELS = {
      clean: '全部结果',
      medium: '需注意及以上',
      high: '仅高危',
    }

    function Section(props) {
      return h('section', { style: sectionStyle },
        h('div', null,
          h('div', { style: { color: 'var(--dsw-alias-label-primary)', fontSize: '14px', fontWeight: 600 } }, props.title),
          props.hint ? h('div', { style: hintStyle }, props.hint) : null),
        props.children)
    }

    function Field(props) {
      return h('div', { style: row },
        h('div', null,
          h('div', { style: labelStyle }, props.title),
          props.desc ? h('div', { style: hintStyle }, props.desc) : null),
        h('div', null, props.children))
    }

    function Badge(props) {
      const token = SEVERITY[props.severity] || SEVERITY.clean
      return h('span', {
        style: {
          color: token.color,
          background: token.bg,
          border: '1px solid ' + token.color,
          borderRadius: '999px',
          padding: '1px 8px',
          fontSize: '11.5px',
          fontWeight: 600,
          whiteSpace: 'nowrap',
        },
      }, token.label)
    }

    function formatTime(ts) {
      if (!ts) return '—'
      try {
        return new Date(ts).toLocaleString('zh-CN', { hour12: false })
      } catch {
        return '—'
      }
    }

    function formatBytes(bytes) {
      const value = Number(bytes) || 0
      if (!value) return '0 B'
      if (value < 1024 * 1024) return Math.round(value / 1024) + ' KB'
      if (value < 1024 * 1024 * 1024) return (value / (1024 * 1024)).toFixed(1) + ' MB'
      return (value / (1024 * 1024 * 1024)).toFixed(2) + ' GB'
    }

    async function getJson(url) {
      const response = await fetch(url, { cache: 'no-store' })
      if (!response.ok) throw new Error('HTTP ' + response.status)
      return response.json()
    }

    async function postAction(body) {
      const response = await fetch(API + '/action', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!response.ok) throw new Error('HTTP ' + response.status)
      return response.json()
    }

    function useSteamState(intervalMs) {
      const [data, setData] = React.useState(null)
      const [error, setError] = React.useState('')

      const refresh = React.useCallback(() => {
        let alive = true
        getJson(API + '/state')
          .then((value) => {
            if (!alive) return
            setData(value)
            setError('')
          })
          .catch((cause) => {
            if (alive) setError(String(cause && cause.message ? cause.message : cause))
          })
        return () => {
          alive = false
        }
      }, [])

      React.useEffect(() => {
        const cancel = refresh()
        const id = window.setInterval(refresh, intervalMs)
        return () => {
          cancel()
          window.clearInterval(id)
        }
      }, [refresh, intervalMs])

      return { data, error, refresh }
    }

    function StatusCard(props) {
      const data = props.data
      if (!data) {
        return h('div', { style: hintStyle }, props.error ? '读取失败：' + props.error : '读取中…')
      }
      const counts = data.counts || {}
      const running = data.steamRunning
      const items = [
        { key: 'steam', label: 'Steam 安装', value: data.steamRoot || '未找到 Steam' },
        { key: 'libs', label: '库数量', value: (data.libraries || []).length + ' 个' },
        { key: 'state', label: 'Steam 进程', value: running === null ? '未知' : running ? '正在运行' : '未运行' },
        { key: 'guard', label: '守护状态', value: data.enabled ? '每 ' + data.settings.intervalSec + ' 秒检测' : '已暂停' },
        { key: 'last', label: '上次检测', value: formatTime(data.lastTick) },
        { key: 'known', label: '已知 mod', value: counts.known + ' 个' },
        { key: 'queue', label: '待扫描', value: counts.queue + ' 个' },
        { key: 'downloads', label: '正在下载', value: ((data.downloads || []).length) + ' 个' },
        { key: 'alerts', label: '告警记录', value: counts.alerts + ' 条' },
        { key: 'notify', label: '提醒级别', value: MIN_NOTIFY_LABELS[data.settings.minNotify] || MIN_NOTIFY_LABELS.clean },
      ]
      return h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px' } },
        items.map((item) => h('div', {
          key: item.key,
          style: {
            border: '1px solid var(--dsw-alias-border-l1)',
            borderRadius: '10px',
            padding: '10px 12px',
            background: 'var(--dsw-alias-bg-layer-2)',
            minWidth: 0,
          },
        },
          h('div', { style: hintStyle }, item.label),
          h('div', {
            style: {
              color: 'var(--dsw-alias-label-primary)',
              fontSize: '12.5px',
              fontWeight: 500,
              marginTop: '4px',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            },
            title: String(item.value),
          }, String(item.value)))))
    }

    function AlertCard(props) {
      const alert = props.alert
      const findings = (alert.findings || []).filter((item) => item.level !== 'low').slice(0, 6)
      return h('div', {
        style: {
          border: '1px solid var(--dsw-alias-border-l1)',
          borderLeft: '4px solid ' + (SEVERITY[alert.severity] || SEVERITY.clean).color,
          borderRadius: '10px',
          padding: '12px 14px',
          background: 'var(--dsw-alias-bg-layer-2)',
          display: 'grid',
          gap: '6px',
        },
      },
        h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' } },
          h(Badge, { severity: alert.severity }),
          h('span', { style: { color: 'var(--dsw-alias-label-primary)', fontSize: '13px', fontWeight: 600 } },
            (alert.game || '未知游戏') + ' · ' + (alert.title || '未命名项目')),
          h('span', { style: hintStyle }, formatTime(alert.ts)),
          alert.ackAt ? h('span', { style: hintStyle }, '已读') : null),
        h('div', { style: { ...hintStyle, marginTop: 0, wordBreak: 'break-all' } },
          'pfid ' + alert.pfid + ' · ' + alert.files + ' 个文件 / ' + formatBytes(alert.bytes) + ' · ' + alert.summary),
        h('div', { style: { ...hintStyle, marginTop: 0, wordBreak: 'break-all' } }, alert.dir),
        findings.length > 0
          ? h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '2px' } },
            findings.map((item, index) => h('span', {
              key: index,
              title: item.file || '',
              style: {
                fontSize: '11.5px',
                color: (SEVERITY[item.level] || SEVERITY.clean).color,
                background: 'var(--dsw-alias-bg-layer-1, transparent)',
                border: '1px solid var(--dsw-alias-border-l1)',
                borderRadius: '6px',
                padding: '1px 7px',
                maxWidth: '100%',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              },
            }, item.label + (item.file ? '：' + item.file : ''))))
          : null,
        h('div', { style: { display: 'flex', gap: '8px', marginTop: '4px' } },
          h('button', {
            type: 'button',
            style: subtleButton,
            onClick: () => {
              postAction({ action: 'open', path: alert.dir }).catch(() => {})
            },
          }, '打开 mod 文件夹'),
          h('span', { style: hintStyle }, alert.banned ? 'Steam 已封禁此项目' : '')))
    }

    function SettingsPage() {
      const { data, error, refresh } = useSteamState(5000)
      const [settings, setSettings] = React.useState(null)
      const [saved, setSaved] = React.useState(null)
      const [status, setStatus] = React.useState('')
      const [busy, setBusy] = React.useState(false)

      React.useEffect(() => {
        if (data && data.settings && !settings) {
          setSettings(data.settings)
          setSaved(data.settings)
        }
      }, [data, settings])

      if (!settings) {
        return h('div', { style: { padding: '24px', color: 'var(--dsw-alias-label-secondary)', fontSize: '13px' } },
          error ? '读取设置失败：' + error : '加载中…')
      }

      const patch = (next) => setSettings(Object.assign({}, settings, next))
      const dirty = saved ? JSON.stringify(saved) !== JSON.stringify(settings) : false

      const save = async () => {
        setBusy(true)
        try {
          const response = await fetch(API + '/config', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ settings }),
          })
          if (!response.ok) throw new Error('HTTP ' + response.status)
          const result = await response.json()
          setSettings(result.settings)
          setSaved(result.settings)
          setStatus('已保存，检测会立即按新设置运行。')
          refresh()
        } catch (cause) {
          setStatus('保存失败：' + String(cause))
        } finally {
          setBusy(false)
        }
      }

      const act = async (action, message, extra) => {
        setBusy(true)
        setStatus('处理中…')
        try {
          await postAction(Object.assign({ action }, extra || {}))
          setStatus(message)
          refresh()
        } catch (cause) {
          setStatus('操作失败：' + String(cause))
        } finally {
          setBusy(false)
        }
      }

      const toggleMaster = async (value) => {
        setBusy(true)
        setStatus('处理中…')
        try {
          const response = await fetch(API + '/config', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ settings: { enabled: value } }),
          })
          if (!response.ok) throw new Error('HTTP ' + response.status)
          const result = await response.json()
          setSettings(Object.assign({}, settings, { enabled: value }))
          setSaved(Object.assign({}, saved || result.settings, { enabled: value }))
          setStatus(value ? '总开关已开：开始监测、扫描与提醒。' : '总开关已关：不检测、不扫描、不弹任何卡片。')
          refresh()
        } catch (cause) {
          setStatus('切换失败：' + String(cause))
        } finally {
          setBusy(false)
        }
      }

      const alerts = (data && data.alerts ? data.alerts : []).slice(0, 20)

      return h('div', { style: page },
        h('div', { style: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' } },
          h('div', null,
            h('div', { style: { color: 'var(--dsw-alias-label-primary)', fontSize: '17px', fontWeight: 600 } }, 'Steam 哨兵'),
            h('div', { style: { ...hintStyle, marginTop: '6px' } },
              'Steam 工坊开始下载或更新 mod 时，先取回标题/游戏名，再静态扫描内容目录；发现可执行文件、伪装后缀、脚本下载命令这类特征就弹窗提醒。不执行 mod 内容，也不改动 Steam 目录。')),
          h('div', { style: { display: 'flex', gap: '8px', alignItems: 'center', flexShrink: 0 } },
            h('button', { type: 'button', style: primaryButton, disabled: busy, onClick: save }, dirty ? '保存修改' : '保存'),
            h('button', { type: 'button', style: secondaryButton, disabled: busy, onClick: () => act('tick', '已立即检测一次。') }, '立即检测'))),

        h('div', { style: { display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap', minHeight: '18px' } },
          status ? h('span', { role: 'status', style: hintStyle }, status) : null,
          dirty ? h('span', { style: { color: 'var(--dsw-alias-brand-primary)', fontSize: '12px', fontWeight: 600 } }, '● 有未保存的修改') : null,
          error ? h('span', { style: hintStyle }, '状态刷新失败：' + error) : null),

        h(Section, { title: '当前状态', hint: '数据来自本机 Steam 目录与日志，每 ' + (data ? data.settings.intervalSec : settings.intervalSec) + ' 秒刷新一次。' },
          h(StatusCard, { data, error })),

        h('div', {
          style: {
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap',
            padding: '14px 16px', borderRadius: '10px',
            background: settings.enabled ? 'var(--dsw-alias-bg-layer-2)' : 'var(--dsw-alias-bg-layer-1)',
            border: '1px solid ' + (settings.enabled ? 'var(--dsw-alias-brand-primary)' : 'var(--dsw-alias-border-l1)'),
          },
        },
          h('div', { style: { display: 'grid', gap: '4px', minWidth: 0 } },
            h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' } },
              h('span', { style: { color: 'var(--dsw-alias-label-primary)', fontSize: '15px', fontWeight: 600 } }, '总开关'),
              h('span', {
                style: {
                  fontSize: '11.5px', fontWeight: 600, padding: '1px 8px', borderRadius: '999px',
                  color: settings.enabled ? '#1f8f4e' : 'var(--dsw-alias-label-secondary)',
                  border: '1px solid ' + (settings.enabled ? '#1f8f4e' : 'var(--dsw-alias-border-l1)'),
                },
              }, settings.enabled ? '监测中' : '已关闭')),
            h('div', { style: hintStyle }, settings.enabled
              ? '正在监测 Steam 工坊：开始下载会提醒，扫描结果会按级别弹卡。'
              : '不检测、不扫描、不弹任何卡片；历史记录保留，重新打开即恢复。')),
          h('label', { style: { display: 'flex', gap: '8px', alignItems: 'center', cursor: 'pointer', flexShrink: 0 } },
            h('input', { type: 'checkbox', checked: Boolean(settings.enabled), disabled: busy, onChange: (event) => toggleMaster(event.target.checked) }),
            h('span', { style: { color: 'var(--dsw-alias-label-primary)', fontSize: '13px' } }, settings.enabled ? '开' : '关'))),

        h(Section, { title: '当前状态', hint: '数据来自本机 Steam 目录与日志，每 ' + (data ? data.settings.intervalSec : settings.intervalSec) + ' 秒刷新一次。' },
          h(StatusCard, { data, error })),

        h(Section, { title: '监测节奏', hint: '总开关打开后，按这个节奏轮询 Steam 目录。' },
          h(Field, { title: '检测间隔', desc: '5 – 120 秒；越小越实时，越费 CPU' },
            h('div', { style: { display: 'flex', gap: '8px', alignItems: 'center' } },
              h('input', {
                type: 'number', min: 5, max: 120, step: 1, value: settings.intervalSec,
                onChange: (event) => patch({ intervalSec: Number(event.target.value) }),
                style: Object.assign({}, inputStyle, { width: '100px' }),
              }),
              h('span', { style: hintStyle }, '秒')))),

        h(Section, { title: '提醒策略', hint: '决定什么情况弹卡片、弹多大声、什么时候别吵你。' },
          h(Field, { title: '下载开始就提醒', desc: 'Steam 一开始接收文件就先弹一张蓝色卡片，不等到下载完成' },
            h('label', { style: { display: 'flex', gap: '8px', alignItems: 'center', color: 'var(--dsw-alias-label-primary)', fontSize: '13px', cursor: 'pointer' } },
              h('input', { type: 'checkbox', checked: Boolean(settings.startCard), onChange: (event) => patch({ startCard: event.target.checked }) }),
              settings.startCard ? '开' : '关')),
          h(Field, { title: '提醒级别', desc: '低于该级别的结果只记录、不弹卡' },
            h('select', {
              value: settings.minNotify || 'clean',
              onChange: (event) => patch({ minNotify: event.target.value }),
              style: Object.assign({}, inputStyle, { width: '190px' }),
            },
              h('option', { value: 'clean' }, '全部结果（含干净）'),
              h('option', { value: 'medium' }, '需注意及以上'),
              h('option', { value: 'high' }, '仅高危'))),
          h(Field, { title: '提示音', desc: '弹窗时响一声' },
            h('label', { style: { display: 'flex', gap: '8px', alignItems: 'center', color: 'var(--dsw-alias-label-primary)', fontSize: '13px', cursor: 'pointer' } },
              h('input', { type: 'checkbox', checked: Boolean(settings.sound), onChange: (event) => patch({ sound: event.target.checked }) }),
              settings.sound ? '开' : '关')),
          h(Field, { title: '弹窗停留', desc: '5 – 120 秒；点卡片可打开 mod 文件夹' },
            h('div', { style: { display: 'flex', gap: '8px', alignItems: 'center' } },
              h('input', {
                type: 'number', min: 5, max: 120, step: 1, value: Math.round(settings.durationMs / 1000),
                onChange: (event) => patch({ durationMs: Number(event.target.value) * 1000 }),
                style: Object.assign({}, inputStyle, { width: '100px' }),
              }),
              h('span', { style: hintStyle }, '秒'))),
          h(Field, { title: '同一 mod 冷却', desc: '5 – 240 分钟；期间同一个 mod 反复下载不重复弹“开始下载”' },
            h('div', { style: { display: 'flex', gap: '8px', alignItems: 'center' } },
              h('input', {
                type: 'number', min: 5, max: 240, step: 5, value: settings.dedupeMin,
                onChange: (event) => patch({ dedupeMin: Number(event.target.value) }),
                style: Object.assign({}, inputStyle, { width: '100px' }),
              }),
              h('span', { style: hintStyle }, '分钟'))),
          h(Field, { title: '免打扰时段', desc: '留空关闭；时段内非高危不弹卡（记录照常）' },
            h('div', { style: { display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' } },
              h('input', {
                type: 'time', value: settings.quietStart || '',
                onChange: (event) => patch({ quietStart: event.target.value }),
                style: Object.assign({}, inputStyle, { width: '120px' }),
              }),
              h('span', { style: hintStyle }, '至'),
              h('input', {
                type: 'time', value: settings.quietEnd || '',
                onChange: (event) => patch({ quietEnd: event.target.value }),
                style: Object.assign({}, inputStyle, { width: '120px' }),
              }),
              settings.quietStart || settings.quietEnd
                ? h('button', { type: 'button', style: subtleButton, disabled: busy, onClick: () => patch({ quietStart: '', quietEnd: '' }) }, '清除时段')
                : null))),

        h(Section, { title: '扫描范围', hint: '只读文件头与文件名，不执行 mod 内容。' },
          h(Field, { title: '单次扫描上限', desc: '超大 mod 超过这个文件数就只抽查头部文件' },
            h('input', {
              type: 'number', min: 500, max: 200000, step: 500, value: settings.maxFiles,
              onChange: (event) => patch({ maxFiles: Number(event.target.value) }),
              style: Object.assign({}, inputStyle, { width: '130px' }),
            }))),

        h(Section, { title: '处置', hint: '开启后，命中高危特征的文件会被移出 mod 目录、放进插件的隔离区；该 mod 可能因此缺文件。' },
          h(Field, { title: '强制隔离可疑文件', desc: '仅对高危命中（伪装 exe、脚本下载、可执行文件）生效；默认关' },
            h('label', { style: { display: 'flex', gap: '8px', alignItems: 'center', color: 'var(--dsw-alias-label-primary)', fontSize: '13px', cursor: 'pointer' } },
              h('input', { type: 'checkbox', checked: Boolean(settings.quarantine), onChange: (event) => patch({ quarantine: event.target.checked }) }),
              settings.quarantine ? '开' : '关')),
          h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
            h('button', { type: 'button', style: secondaryButton, disabled: busy, onClick: () => act('open-quarantine', '已在资源管理器打开隔离区。') }, '打开隔离区')),
          !data || !Array.isArray(data.quarantine) || data.quarantine.length === 0
            ? h('div', { style: hintStyle }, '隔离区是空的。')
            : h('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px' } },
                data.quarantine.map((rec) => h('div', {
                  key: rec.id,
                  style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', padding: '8px 10px', borderRadius: '8px', background: 'var(--dsw-alias-bg-layer-2)' },
                },
                  h('div', { style: { minWidth: 0 } },
                    h('div', { style: { color: 'var(--dsw-alias-label-primary)', fontSize: '13px', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
                      (rec.title || rec.pfid || rec.id) + ' · ' + (rec.game || rec.appid || '')),
                    h('div', { style: hintStyle }, formatTime(rec.at) + ' · 移出 ' + (rec.moved ? rec.moved.length : 0) + ' 个文件' + (rec.failed && rec.failed.length ? ' · 失败 ' + rec.failed.length + ' 个' : ''))),
                  h('button', { type: 'button', style: secondaryButton, disabled: busy, onClick: () => act('restore-quarantine', '已把隔离文件放回原 mod 目录。', { id: rec.id }) }, '恢复'))))),

        h(Section, { title: '正在下载', hint: 'Steam 开始接收文件时这里就会出现；进度来自工坊下载缓存目录，下载完成后会做正式扫描。' },
          !data || !Array.isArray(data.downloads) || data.downloads.length === 0
            ? h('div', { style: hintStyle }, '当前没有进行中的工坊下载。')
            : h('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px' } },
                data.downloads.map((dl) => h('div', {
                  key: dl.appid + '/' + dl.pfid,
                  style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', padding: '8px 10px', borderRadius: '8px', background: 'var(--dsw-alias-bg-layer-2)' },
                },
                  h('div', { style: { minWidth: 0 } },
                    h('div', { style: { color: 'var(--dsw-alias-label-primary)', fontSize: '13px', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, dl.title || '（正在获取标题…）'),
                    h('div', { style: hintStyle }, (dl.game || '未知游戏') + ' · ' + dl.appid + '/' + dl.pfid)),
                  h('div', { style: { ...hintStyle, color: 'var(--dsw-alias-brand-primary)', whiteSpace: 'nowrap', flexShrink: 0 } }, '已接收 ' + formatBytes(dl.bytes)))))),

        h(Section, { title: '维护与测试', hint: '不改任何 Steam 文件；自检只在插件目录里造一个假 mod。' },
          h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
            h('button', { type: 'button', style: secondaryButton, disabled: busy, onClick: () => act('test-notify', '已按示例数据弹出测试卡片。') }, '弹一张测试卡片'),
            h('button', { type: 'button', style: secondaryButton, disabled: busy, onClick: () => act('self-test', '自检完成：生成假 mod、真实扫描并弹窗，记录已进列表。') }, '跑一次自检（假 mod）'),
            h('button', { type: 'button', style: secondaryButton, disabled: busy, onClick: () => act('clear-alerts', '告警记录已清空。') }, '清空告警记录'),
            h('button', { type: 'button', style: secondaryButton, disabled: busy, onClick: () => act('open-data', '已在资源管理器打开插件目录（配置、日志、状态都在里面）。') }, '打开插件目录')),
          h('div', { style: hintStyle }, '测试卡片用示例 mod 数据；自检会在插件目录生成一个假 mod（伪装 exe、脚本下载命令、DLL）走完整扫描链路，不碰 Steam。')),

        h(Section, { title: '告警记录', hint: '最近 20 条，新的在上面。每次工坊下载/更新 mod 会记录一条；未读的会同时在界面右下角浮出。' },
          alerts.length === 0
            ? h('div', { style: hintStyle }, '还没有记录。等 Steam 下载或更新一个 mod，或点上面的“立即检测”。')
            : h('div', { style: { display: 'grid', gap: '10px' } },
              alerts.map((alert) => h(AlertCard, { key: alert.id, alert })))),
      )
    }

    function OverlayToast() {
      const [alert, setAlert] = React.useState(null)
      const [visible, setVisible] = React.useState(false)
      const shownRef = React.useRef(new Set())

      React.useEffect(() => {
        let disposed = false
        const poll = () => {
          getJson(API + '/state')
            .then((data) => {
              if (disposed) return
              const list = data && Array.isArray(data.alerts) ? data.alerts : []
              const next = list.find((item) => !item.ackAt && item.severity !== 'clean' && !shownRef.current.has(item.id))
              if (next) {
                shownRef.current.add(next.id)
                setAlert(next)
                setVisible(true)
                postAction({ action: 'ack', ids: [next.id] }).catch(() => {})
              }
            })
            .catch(() => {})
        }
        poll()
        const id = window.setInterval(poll, 6000)
        return () => {
          disposed = true
          window.clearInterval(id)
        }
      }, [])

      React.useEffect(() => {
        if (!visible) return undefined
        const id = window.setTimeout(() => setVisible(false), 12000)
        return () => window.clearTimeout(id)
      }, [visible, alert])

      if (!visible || !alert) return null
      const token = SEVERITY[alert.severity] || SEVERITY.clean
      return h('div', {
        style: {
          position: 'fixed',
          right: '18px',
          bottom: '18px',
          zIndex: 2147483000,
          width: '400px',
          maxWidth: 'calc(100vw - 36px)',
          pointerEvents: 'none',
        },
      },
        h('div', {
          style: {
            pointerEvents: 'auto',
            background: '#1d1f24',
            color: '#f2f3f5',
            border: '1px solid rgba(255,255,255,0.12)',
            borderLeft: '4px solid ' + token.color,
            borderRadius: '12px',
            boxShadow: '0 14px 44px rgba(0,0,0,0.42)',
            padding: '14px 16px',
            display: 'grid',
            gap: '6px',
            fontFamily: '"Segoe UI", "Microsoft YaHei UI", system-ui, sans-serif',
          },
        },
          h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
            h('span', { style: { color: token.color, fontSize: '12px', fontWeight: 700 } },
              alert.severity === 'high' ? 'Steam 工坊 · 高危' : 'Steam 工坊 · 注意'),
            h('span', { style: { marginLeft: 'auto', cursor: 'pointer', opacity: 0.7, fontSize: '12px' }, onClick: () => setVisible(false) }, '关闭')),
          h('div', { style: { fontSize: '13.5px', fontWeight: 600, lineHeight: 1.4 } },
            (alert.game || '未知游戏') + ' · ' + (alert.title || '未命名项目')),
          h('div', { style: { fontSize: '12px', color: '#b6bcc6', lineHeight: 1.5, wordBreak: 'break-all' } },
            alert.summary + ' · ' + alert.files + ' 个文件 / ' + formatBytes(alert.bytes)),
          h('div', { style: { fontSize: '11.5px', color: '#8b929e', wordBreak: 'break-all' } }, alert.dir),
          h('div', { style: { display: 'flex', gap: '10px', marginTop: '2px' } },
            h('span', {
              style: { fontSize: '12px', color: token.color, cursor: 'pointer', fontWeight: 600 },
              onClick: () => {
                postAction({ action: 'open', path: alert.dir }).catch(() => {})
              },
            }, '打开文件夹'),
            h('span', { style: { fontSize: '12px', color: '#8b929e' } }, '已在「设置 → Steam 哨兵」建档'))))
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        try {
          ctx.slots.inject('settings.section', () => ctx.slots.register(
            { name: 'settings.section', id: 'steam-sentry', order: 26, label: 'Steam 哨兵' },
            SettingsPage,
          ))
        } catch (error) {
          console.error('[steam-sentry] settings section failed', error)
        }
        try {
          ctx.slots.inject('shell.overlay', () => ctx.slots.register(
            { name: 'shell.overlay', id: 'steam-sentry-toast', order: 80, label: 'Steam 哨兵' },
            OverlayToast,
          ))
        } catch (error) {
          console.error('[steam-sentry] overlay failed', error)
        }
      },
    }
  },
})
