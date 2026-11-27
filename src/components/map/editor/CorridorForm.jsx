/**
 * CorridorForm — Formulário para editar acessibilidade do eixo navegável do corredor.
 */
import { AccentButton } from "../../ui/AccentButton";
import { GhostButton } from "../../ui/GhostButton";

export function CorridorForm({
  theme,
  poiAcessivel,
  setPoiAcessivel,
  onSave,
  onCancel,
}) {
  const isDark = theme === 'dark';

  return (
    <div className="flex flex-col gap-4">
      <div className={`p-4 rounded-xl border ${isDark ? 'bg-[#0f2346] border-white/10' : 'bg-white border-[#1B2F55]/15'}`}>
        <p className={`text-sm font-bold ${isDark ? 'text-white' : 'text-[#1B2F55]'}`}>
          Corredor
        </p>

        <p className={`mt-3 text-xs leading-relaxed ${isDark ? 'text-white/55' : 'text-[#1B2F55]/55'}`}>
          A borda do corredor é gerada automaticamente a partir desta linha. Desenhe o eixo pelo caminho livre; corredores próximos se conectam quando suas faixas se encontram.
        </p>

        <label className="flex items-center gap-2 mt-4 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={poiAcessivel}
            onChange={(e) => setPoiAcessivel(e.target.checked)}
          />
          <span className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-[#1B2F55]'}`}>
            Rota acessível (sem escadas)
          </span>
        </label>
      </div>

      <AccentButton onClick={onSave} className="w-full">
        Salvar corredor
      </AccentButton>
      <GhostButton theme={theme} onClick={onCancel} className="w-full" size="sm">
        Cancelar
      </GhostButton>
    </div>
  );
}
