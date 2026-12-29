import React from 'react';
import Editor from '@monaco-editor/react';

export const LANGUAGE_TEMPLATES = {
  java: `public class Main {
    public static void main(String[] args) {
        System.out.println("Hello World");
    }
}`,
  python: `print("Hello World")`,
  cpp: `#include <iostream>
using namespace std;

int main() {
    cout << "Hello World" << endl;
    return 0;
}`,
};

const MONACO_LANGUAGE_MAP = {
  java: 'java',
  python: 'python',
  cpp: 'cpp',
};

const statusPillClass = (statusMeta) =>
  statusMeta?.tone || 'border-[#CBD2DC] bg-white text-[#111827]';

const handleEditorBeforeMount = (monaco) => {
  monaco.editor.defineTheme('codearena-light', {
    base: 'vs',
    inherit: true,
    rules: [],
    colors: {
      'editor.background': '#FFFFFF',
      'editor.foreground': '#111827',
      'editor.lineHighlightBackground': '#F6F7F9',
      'editorGutter.background': '#FAFBFD',
      'editorLineNumber.foreground': '#9CA3AF',
      'editorLineNumber.activeForeground': '#111827',
      'editor.selectionBackground': '#CCFBF1',
      'editor.inactiveSelectionBackground': '#E4E7EC',
      'editorCursor.foreground': '#0F766E',
      'editorIndentGuide.background1': '#E4E7EC',
    },
  });
};

const CodeEditor = ({
  code,
  setCode,
  language,
  setLanguage,
  input,
  setInput,
  onRun,
  onSubmit,
  isRunning,
  isSubmitting = false,
  statusMeta,
  languageLabel,
  onReset,
  isProblemMode = false,
  hideInput = false,
  compactHeader = false,
  hideActionsBar = false,
}) => {
  const [showInput, setShowInput] = React.useState(true);

  React.useEffect(() => {
    if (input) {
      setShowInput(true);
    }
  }, [input]);

  const handleLanguageChange = (nextLanguage) => {
    setLanguage(nextLanguage);
    setCode(LANGUAGE_TEMPLATES[nextLanguage] || '');
  };

  const handleReset = () => {
    if (onReset) {
      onReset();
    } else {
      setCode(LANGUAGE_TEMPLATES[language] || '');
    }
  };

  const monacoLanguage = MONACO_LANGUAGE_MAP[language] || 'java';

  const containerClass = isProblemMode
    ? 'flex h-full min-h-0 flex-col overflow-hidden rounded-xl border border-[#E4E7EC] bg-white shadow-sm'
    : 'flex h-full max-h-[calc(100vh-7rem)] min-h-0 flex-col overflow-hidden rounded-xl border border-[#E4E7EC] bg-white shadow-sm';

  return (
    <div className={containerClass}>
      <div className={`flex items-center justify-between gap-3 border-b border-[#E4E7EC] bg-[#F8FAFC] ${compactHeader ? 'px-3 py-1.5' : 'px-4 py-2 sm:px-5'}`}>
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            {!compactHeader && (
              <h2 className="truncate text-sm font-semibold text-[#111827]">Editor</h2>
            )}
            <label htmlFor="editor-language-select" className="sr-only">
              Select programming language
            </label>
            <div className="relative inline-flex items-center">
              <select
                id="editor-language-select"
                value={language}
                disabled={isRunning || isSubmitting}
                onChange={(e) => setLanguage(e.target.value)}
                className={`appearance-none rounded-lg border pl-2.5 pr-7 py-1 text-xs font-semibold outline-none transition-colors cursor-pointer hover:border-[#0F766E] focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15 disabled:opacity-60 disabled:cursor-not-allowed ${statusPillClass(statusMeta)}`}
              >
                <option value="java" className="bg-white text-[#111827]">Java</option>
                <option value="python" className="bg-white text-[#111827]">Python</option>
                <option value="cpp" className="bg-white text-[#111827]">C++</option>
              </select>
              <svg
                className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-[#6B7280]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
              >
                <polyline points="6 9 12 15 18 9" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
          {!compactHeader && (
            <p className="mt-0.5 text-xs text-[#6B7280]">
              Write code and run against the current input.
            </p>
          )}
        </div>

        {compactHeader && (
          <button
            type="button"
            onClick={handleReset}
            disabled={isRunning || isSubmitting}
            title="Reset to starter code"
            className="inline-flex items-center gap-1 rounded-md border border-[#CBD2DC] bg-white px-2.5 py-1 text-[11px] font-medium text-[#4B5563] transition-colors hover:bg-[#F1F3F6] hover:text-[#111827] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
              <path d="M4 4v6h6" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M20 20v-6h-6" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M20 8a8 8 0 00-13.66-5.66L4 4" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M4 16a8 8 0 0013.66 5.66L20 20" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>Reset</span>
          </button>
        )}
      </div>

      <div className={`min-h-0 flex-[1_1_auto] overflow-hidden ${!hideActionsBar || !hideInput ? 'border-b border-[#E4E7EC]' : ''}`}>
        <Editor
          height="100%"
          theme="codearena-light"
          beforeMount={handleEditorBeforeMount}
          language={monacoLanguage}
          value={code}
          onChange={(value) => setCode(value ?? '')}
          options={{
            fontSize: 14,
            fontFamily: "'JetBrains Mono', 'Fira Code', 'Consolas', 'Courier New', monospace",
            minimap: { enabled: false },
            automaticLayout: true,
            scrollBeyondLastLine: false,
            tabSize: 4,
            insertSpaces: true,
            autoIndent: 'full',
            formatOnType: true,
            formatOnPaste: true,
            readOnly: isRunning,
            wordWrap: 'on',
            padding: { top: 14, bottom: 14 },
            lineNumbers: 'on',
            renderLineHighlight: 'all',
            cursorBlinking: 'smooth',
            cursorSmoothCaretAnimation: 'on',
            fontLigatures: true,
            smoothScrolling: true,
          }}
          loading={
            <div className="flex h-full items-center justify-center bg-white text-sm text-[#6B7280]">
              Loading editor...
            </div>
          }
        />
      </div>

      {!hideActionsBar && (
        <div className={`flex flex-wrap items-center justify-between gap-2.5 ${!hideInput ? 'border-b' : ''} border-[#E4E7EC] bg-[#F8FAFC] px-4 py-2 sm:px-5`}>
        <div className="flex items-center gap-2 text-xs text-[#6B7280]">
          <span className="rounded-md border border-[#E4E7EC] bg-white px-2 py-0.5 font-medium text-[#4B5563]">
            Monaco
          </span>
          <span className="hidden sm:inline">Quick edits & sandbox execution</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            disabled={isRunning}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD2DC] bg-white px-3 py-1.5 text-xs font-medium text-[#111827] transition-colors hover:bg-[#F1F3F6] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M4 4v6h6" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M20 20v-6h-6" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M20 8a8 8 0 00-13.66-5.66L4 4" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M4 16a8 8 0 0013.66 5.66L20 20" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Reset
          </button>

          <button
            type="button"
            onClick={onRun}
            disabled={isRunning || isSubmitting}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
              isProblemMode && onSubmit
                ? 'border border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E] hover:bg-[#CCFBF1]/60'
                : 'bg-[#0F766E] text-white hover:bg-[#0D645E]'
            }`}
          >
            {isRunning ? (
              <>
                <svg className="h-3.5 w-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Running
              </>
            ) : (
              <>
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M8 5l11 7-11 7V5z" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M3 5v14" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Run Code
              </>
            )}
          </button>

          {isProblemMode && onSubmit && (
            <button
              type="button"
              onClick={onSubmit}
              disabled={isRunning || isSubmitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#047857] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#065F46] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <svg className="h-3.5 w-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Submitting
                </>
              ) : (
                <>
                  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Submit
                </>
              )}
            </button>
          )}
        </div>
      </div>
      )}

      {!hideInput && (
        <div className={`flex shrink-0 min-h-0 flex-col border-t border-[#E4E7EC] bg-[#F8FAFC] ${showInput ? 'max-h-40' : ''}`}>
          <div className="border-b border-[#E4E7EC] px-4 py-2 sm:px-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowInput(!showInput)}
                  className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#4B5563] hover:text-[#111827] transition-colors"
                  title={showInput ? 'Collapse input' : 'Expand input'}
                >
                  <span>Input</span>
                  <svg
                    className={`h-3 w-3 text-[#6B7280] transition-transform duration-200 ${showInput ? 'rotate-180' : ''}`}
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
                  </svg>
                </button>
                <span className="text-xs text-[#6B7280]">stdin</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-md border border-[#E4E7EC] bg-white px-2 py-0.5 text-[11px] tabular-nums text-[#6B7280]">
                  {input ? `${input.length} chars` : 'Empty'}
                </span>
              </div>
            </div>
          </div>

          {showInput && (
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="min-h-24 flex-1 resize-none overflow-y-auto bg-white px-4 py-2.5 font-mono text-sm text-[#111827] outline-none placeholder:text-[#9CA3AF] focus:bg-[#FAFBFD] sm:px-5"
              placeholder={'Example:\n5\n10'}
              spellCheck="false"
              disabled={isRunning}
            />
          )}
        </div>
      )}
    </div>
  );
};

export default CodeEditor;
