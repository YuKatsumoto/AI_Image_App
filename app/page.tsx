"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

const SIZE_OPTIONS = [
  { label: "1024 x 1024", value: "1024x1024" },
  { label: "1536 x 1024", value: "1536x1024" },
  { label: "1024 x 1536", value: "1024x1536" },
] as const;

type GenerationRecord = {
  id: string;
  prompt: string;
  size: string;
  count: number;
  imageUrls: string[];
  status: "success" | "failed";
  errorMessage: string | null;
  createdAt: string;
};

type HistoryResponse = {
  items: GenerationRecord[];
};

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [size, setSize] = useState<(typeof SIZE_OPTIONS)[number]["value"]>(
    "1024x1024",
  );
  const [count, setCount] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [generatedImages, setGeneratedImages] = useState<string[]>([]);
  const [history, setHistory] = useState<GenerationRecord[]>([]);

  const promptLength = useMemo(() => prompt.trim().length, [prompt]);

  async function loadHistory() {
    try {
      const response = await fetch("/api/history?limit=20", {
        cache: "no-store",
      });
      if (!response.ok) {
        return;
      }
      const data = (await response.json()) as HistoryResponse;
      setHistory(data.items);
    } catch {
      // Ignore history loading failures and keep UI responsive.
    }
  }

  useEffect(() => {
    void loadHistory();
  }, []);

  async function handleGenerate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt,
          size,
          count,
        }),
      });

      const payload = (await response.json()) as {
        images?: string[];
        message?: string;
      };

      if (!response.ok || !payload.images) {
        throw new Error(payload.message ?? "画像生成に失敗しました。");
      }

      setGeneratedImages(payload.images);
      await loadHistory();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "予期せぬエラーが発生しました。";
      setErrorMessage(message);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="container">
      <header className="header">
        <h1>AI Image App</h1>
        <p>プロンプトから画像を生成するシンプルなMVPです。</p>
      </header>

      <main className="content">
        <section className="panel">
          <h2>画像生成</h2>
          <form className="form" onSubmit={handleGenerate}>
            <label className="field">
              <span>プロンプト</span>
              <textarea
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                placeholder="例: 夕焼けの海辺、アニメ風、柔らかい光"
                rows={6}
                required
                maxLength={1000}
              />
              <small>{promptLength} / 1000 文字</small>
            </label>

            <div className="row">
              <label className="field">
                <span>サイズ</span>
                <select
                  value={size}
                  onChange={(event) =>
                    setSize(
                      event.target.value as (typeof SIZE_OPTIONS)[number]["value"],
                    )
                  }
                >
                  {SIZE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span>枚数</span>
                <select
                  value={count}
                  onChange={(event) => setCount(Number(event.target.value))}
                >
                  {[1, 2, 3, 4].map((value) => (
                    <option key={value} value={value}>
                      {value} 枚
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <button
              className="button"
              type="submit"
              disabled={isLoading || promptLength < 3}
            >
              {isLoading ? "生成中..." : "画像を生成"}
            </button>
          </form>
          {errorMessage ? <p className="error">{errorMessage}</p> : null}
        </section>

        <section className="panel">
          <h2>生成結果</h2>
          {generatedImages.length === 0 ? (
            <p className="empty">まだ画像がありません。プロンプトを入力して生成してください。</p>
          ) : (
            <div className="imageGrid">
              {generatedImages.map((url, index) => (
                <article className="imageCard" key={`${url}-${index}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt={`Generated ${index + 1}`} />
                  <a href={url} download={`generated-${index + 1}.png`}>
                    ダウンロード
                  </a>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="panel">
          <h2>履歴</h2>
          {history.length === 0 ? (
            <p className="empty">履歴はまだありません。</p>
          ) : (
            <ul className="historyList">
              {history.map((item) => (
                <li key={item.id} className="historyItem">
                  <div className="historyMeta">
                    <p>{new Date(item.createdAt).toLocaleString("ja-JP")}</p>
                    <p>{item.status === "success" ? "成功" : "失敗"}</p>
                  </div>
                  <p className="historyPrompt">{item.prompt}</p>
                  {item.status === "failed" && item.errorMessage ? (
                    <p className="error">{item.errorMessage}</p>
                  ) : null}
                  {item.status === "success" ? (
                    <div className="historyThumbs">
                      {item.imageUrls.slice(0, 4).map((url, index) => (
                        <div key={`${item.id}-thumb-${index}`}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={url} alt={`history-${index + 1}`} />
                        </div>
                      ))}
                    </div>
                  ) : null}
                  <button
                    className="secondaryButton"
                    onClick={() => setPrompt(item.prompt)}
                    type="button"
                  >
                    このプロンプトを再利用
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
