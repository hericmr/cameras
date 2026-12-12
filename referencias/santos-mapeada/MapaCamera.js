var filtro = '1=1 ';
var idbai = 0;
var idsta = 0;
var idtca = 0;
var idlog = 0;
var nomeEstilo = 'seges_cameras';
var criarPonto = false;
var carregou = false;
var numero = '';
var relogio;
var requisicaoImagemCentral = 0;
var item = '';
var vectorLayer = null;
var vectorSource = null;
var tela = 0;
var atualizandoImagem = false;
var ultimoTimestamp = 0;
var stMUP = 0;
var popupCamera = null;
var elementoPopupCamera = null;
var eventoCliqueCameras = null;
var eventoMouseCameras = null;
var abaCamerasAtual = 'top';
var totalCamerasAoVivo = 0;
var totalCamerasIndisponiveis = 0;
$(document).on('contextmenu', 'img[src*="/imagemCamera/"]', function (e) {
    e.preventDefault();
    e.stopPropagation();
    return false;
});
$(document).ready(function () {
    var mapa = $('#MAPA').val();
    if (mapa === '') mapa = 'cameras';
    if (verificarAcessoCadastro()) {
        filtro = '1=1 ';
        if ($('#SIGLASECRETARIA').val() === 'CET') filtro += 'and idlogcruz = 0 and idsta = 1';
        montarMapa('SEGES', mapa, filtro);
        montarTela('divCadastro', 'Gestao/Cameras/Camera.html');
        montarTela('divTabelaAuxiliar', 'Gestao/Cameras/MapaCameraTabelasAuxiliares.html');
        montarComboLOG(true, true);
        montarComboBAI('comboBAIPesquisa', 'GBA_CDBAIRROFILTRO', true, true, true);
        if (isMobile() === false) $("#linkPesquisas").click();
    } else {
        filtro = '1=1 and stsantosaovivo = 1';
        criarPontosCameras();
    }
    $('#nomeMapa').text('Câmeras');
    configurarInterfacePublica();
    $('#btnLimpar').click(function () {
        limparPesquisas();
    });
    $("#linkPesquisas").on('click', function () {
        $('#sidebar').removeClass('panel100');
        $('.sidebar-content').show();
        $('#CRITERIO').val('');
        $('#criterioMapaIds').val('');
    });
    $("#linkEstatisticas").on('click', function () {
        $('#sidebar').addClass('panel100');
        $('.sidebar-content').show();
        $('#CRITERIO').val('');
        $('#criterioMapaIds').val('');
        montarGraficos();
    });
    $("#linkRelatorios").on('click', function () {
        $('#sidebar').addClass('panel100');
        $('.sidebar-content').show();
        atualizarCameras();
    });
    $("#linkLegenda").on('click', function () {
        $('#sidebar').removeClass('panel100');
        $('.sidebar-content').show();
    });
    $('#btnRelatorios').click(function () {
        $("#linkRelatorios").click();
    });
    $('#btnImprimirGraficos').off().click(function () {
        imprimirGraficos();
    });
    $("#linkCadastro").on('click', function () {
        $('#sidebar').addClass('panel100');
        $('.sidebar-content').show();
        criarPonto = false;
        $('#btnNovo').off().click(function () {
            novoCAM();
        });
        $('#btnSalvar').off().click(function () {
            salvarCAM();
        });
        $('#btnExcluir').off().click(function () {
            excluirCAM();
        });
        $('#UOR_IDUNIDADEORGANIZACIONAL').off().change().on('change', function () {
            exibirUOR();
        });
        atualizarCamerasCAD();
    });
    $("#linkTabelaAuxiliar").on('click', function () {
        $('#sidebar').removeClass('panel100');
        $('.sidebar-content').show();
    });
    $("#linkImprimirMapa").on('click', function () {
        $('#sidebar').removeClass('panel100');
        $('.sidebar-content').show();
    });
    $('#btnImprimirMapa').click(function () {
        imprimirMapa(map, {
            titulo: 'Câmeras de Monitoramento',
            subtitulo: 'Centro de Controle Operacional'
        });
    });
    $('#btnMapa').click(function () {
        $("#linkPesquisas").click();
    });
    $("#linkCriarPonto").on('click', function (event) {
        event.preventDefault();
        $('.sidebar').addClass('collapsed');
        criarPonto = true;
        setTimeout(function () {
            map.updateSize();
        }, 500);
    });
    $("#divFotos").on("hidden.bs.modal", function () {
        if (!$('#popoverCameraCentral:visible').length) clearInterval(relogio);
    });
    $('#btnFavorito').click(function () {
        gravarFavorito();
    });
    $('#fundoTopCameras').on('click', function (event) {
        if (event.target === this) fecharTopCameras();
    });
}).ajaxError(function (event, jqxhr, settings, exception) {
    if (jqxhr.status === 401) {
        window.location = Global.path;
        return;
    }
    console.error('Erro AJAX:', jqxhr.status, settings.url, exception);
    dialogAguardando.hide('');
});
function limparPesquisas() {
    carregandoDiv('#btnLimpar', true);
    LimparTodosCampos('#divPesquisas');
    nomeEstilo = 'seges_cameras';
    selecionarValorCombo('GBA_CDBAIRROFILTRO', 0);
    selecionarValorCombo('LOG_CODLOGRADOURO', 0);
    selecionarValorCombo('STA_IDSTATUSFILTRO', 0);
    selecionarValorCombo('TCA_IDTIPOCAMERAFILTRO', 0);
    carregandoDiv('#btnLimpar', false);
    $('#criterioMapa').val('');
    $('#criterioMapaIds').val('');
    idcam = 0;
}
function montarComboLOG1(div, combo) {
    carregandoDiv('#' + div, true);
    $.postJSON("/santosmapeada/Planejamento/Logradouro/Logradouro/listarLogradouroAtivo", function (data) {
        criarComboPadrao(div, combo, data, 'LOG_CODLOGRADOURO', 'LOGRADOURO', 'Digite o nome do Logradouro', '0', 'selectpicker', true, false, '');
        carregandoDiv('#' + div, false);
        $('#LOG_CODLOGRADOURO1').change(function () {
            montarComboLOGCruz($('#LOG_CODLOGRADOURO1').val(), 0);
        });
    });
}
function montarComboLOGCruz(idlog, valor) {
    carregandoDiv('comboLOGCRUZ', true);
    $.postJSON("/santosmapeada/Planejamento/Logradouro/TrechoCruzamentos/listarCruzamentosByLOG", {
        args: [idlog === '' ? 0 : idlog]
    }, function (data) {
        criarComboPadrao('comboLOGCRUZ', 'LOG_CODLOGRADOURO2', data, 'CODLOGCRUZ', 'LOGRADOUROCRUZ', 'Logradouro Cruzamento', valor, 'selectpicker', false, false, '');
        carregandoDiv('comboLOGCRUZ', false);
    });
}
function montarComboSTA() {
    carregandoDiv('comboSTAPesquisa', true);
    carregandoDiv('comboSTA', true);
    $.postJSON("/santosmapeada/Gestao/Cameras/Status/listarStatus", function (data) {
        criarComboPadrao('comboSTAPesquisa', 'STA_IDSTATUSFILTRO', data, 'IDSTA', 'STATUS', 'Status', '0', 'selectpicker', false, true, '');
        criarComboPadrao('comboSTA', 'STA_IDSTATUS', data, 'IDSTA', 'STATUS', 'Status', '0', 'selectpicker campoObrigatorio', false, false);
        carregandoDiv('comboSTAPesquisa', false);
        carregandoDiv('comboSTA', false);
        $('#STA_IDSTATUSFILTRO').change(function () {
            montarCriterioMapa();
        });
    });
}
function montarComboTCA() {
    carregandoDiv('comboTCAPesquisa', true);
    carregandoDiv('comboTCA', true);
    $.postJSON("/santosmapeada/Gestao/Cameras/TipoCamera/listarTipoCamera", function (data) {
        criarComboPadrao('comboTCAPesquisa', 'TCA_IDTIPOCAMERAFILTRO', data, 'IDTCA', 'TIPOCAMERA', 'Tipo', '0', 'selectpicker', false, true, '');
        criarComboPadrao('comboTCA', 'TCA_IDTIPOCAMERA', data, 'IDTCA', 'TIPOCAMERA', 'Tipo', '0', 'selectpicker campoObrigatorio', false, false, '');
        carregandoDiv('comboTCAPesquisa', false);
        carregandoDiv('comboTCA', false);
        $('#TCA_IDTIPOCAMERAFILTRO').change(function () {
            montarCriterioMapa();
        });
    });
}
function montarComboSentidoCamera() {
    carregandoDiv('comboSentidoCAM', true);
    $.postJSON("/santosmapeada/Gestao/Cameras/Camera/listarSentidoCamera", function (data) {
        criarComboPadrao('comboSentidoCAM', 'CAM_STSENTIDOCAMERA', data, 'ID', 'DESCRICAO', 'Sentido', 'T', 'selectpicker campoObrigatorio', false, false, '');
        carregandoDiv('comboSentidoCAM', false);
    });
}
function montarComboTTN() {
    carregandoDiv('comboTTN', true);
    $.postJSON("/santosmapeada/Gestao/Cameras/TipoTecnologia/listarTipoTecnologia", function (data) {
        criarComboPadrao('comboTTN', 'TTN_IDTIPOTECNOLOGIA', data, 'IDTTN', 'DESCRICAO', 'Tecnologia', '0', 'selectpicker campoObrigatorio', false, false, '');
        carregandoDiv('comboTTN', false);
    });
}
function montarCriterioMapa() {
    filtro = '1=1 ';
    if ($('#STA_IDSTATUSFILTRO').val() !== '' && $('#STA_IDSTATUSFILTRO').val() !== '0' && $('#STA_IDSTATUSFILTRO').val() !== null) {
        idsta = $('#STA_IDSTATUSFILTRO').val();
        filtro += 'and idsta = ' + idsta + ' ';
    } else {
        idsta = 0;
    }
    if ($('#TCA_IDTIPOCAMERAFILTRO').val() !== '' && $('#TCA_IDTIPOCAMERAFILTRO').val() !== '0' && $('#TCA_IDTIPOCAMERAFILTRO').val() !== null) {
        idtca = $('#TCA_IDTIPOCAMERAFILTRO').val();
        filtro += 'and idtca = ' + idtca + ' ';
    } else {
        idtca = 0;
    }
    if ($('#GBA_CDBAIRROFILTRO').val() !== '' && $('#GBA_CDBAIRROFILTRO').val() !== '0' && $('#GBA_CDBAIRROFILTRO').val() !== null) {
        idbai = $('#GBA_CDBAIRROFILTRO').val();
        filtro += 'and idbai = ' + idbai + ' ';
    } else {
        idbai = 0;
    }
    if ($('#LOG_CODLOGRADOURO').val() !== '' && $('#LOG_CODLOGRADOURO').val() !== '0' && $('#LOG_CODLOGRADOURO').val() !== null) {
        idlog = $('#LOG_CODLOGRADOURO').val();
        filtro += 'and idlog = ' + idlog + ' ';
    } else {
        idlog = 0;
    }
    var estiloAtual = nomeEstilo;
    if (typeof mapatematico !== 'undefined' && mapatematico && mapatematico.getSource) {
        var fonte = mapatematico.getSource();
        if (fonte && fonte.getParams) {
            var parametros = fonte.getParams();
            estiloAtual = parametros.STYLES || parametros.styles || nomeEstilo;
        }
    }
    montarCQL(mapatematico, filtro, estiloAtual);
}
function montarGraficos() {
    idsta = $('#STA_IDSTATUSFILTRO').val();
    idbai = $('#GBA_CDBAIRROFILTRO').val();
    idlog = $('#LOG_CODLOGRADOURO').val();
    idtca = $('#TCA_IDTIPOCAMERAFILTRO').val();
    stMUP = $("input[name=CAM_STMURALHAPAULISTAFILTRO]").is(':checked') ? 1 : 0;
    montarGraficoCameraTipo();
    montarGraficoCameraStatus();
    montarGraficoCameraBairro();
}
function montarGraficoCameraTipo() {
    carregandoDiv('#divGraficoCameraTipo', true);
    $.postJSON("/santosmapeada/Gestao/Cameras/Camera/graficoCameraTipo", {
        args: [idbai, idsta, idtca, '', $('#USU_STLOGADO').val() === '1' ? 1 : 0, idlog, stMUP]
    }, function (data) {
        geraDadosGrafico(data, 'CameraTipoCamera', '', 'divGraficoCameraTipo', FiltrarByCameraTipo, 400, 0, 'pizza', true);
        carregandoDiv('#divGraficoCameraTipo', false);
    });
}
function FiltrarByCameraTipo(id) {
    idtca = id[1];
    selecionarValorCombo('TCA_IDTIPOCAMERAFILTRO', idtca);
}
function montarGraficoCameraStatus() {
    carregandoDiv('#divGraficoCameraStatus', true);
    $.postJSON("/santosmapeada/Gestao/Cameras/Camera/graficoCameraStatus", {
        args: [idbai, idsta, idtca, '', $('#USU_STLOGADO').val() === '1' ? 1 : 0, idlog, stMUP]
    }, function (data) {
        geraDadosGrafico(data, 'CameraStatusCamera', '', 'divGraficoCameraStatus', FiltrarByCameraStatus, 400, 0, 'pizza', true);
        carregandoDiv('#divGraficoCameraStatus', false);
    });
}
function FiltrarByCameraStatus(id) {
    idsta = id[1];
    selecionarValorCombo('STA_IDSTATUSFILTRO', idsta);
}
function montarGraficoCameraBairro() {
    carregandoDiv('#divGraficoCameraBairro', true);
    $.postJSON("/santosmapeada/Gestao/Cameras/Camera/graficoCameraBairro", {
        args: [idbai, idsta, idtca, '', $('#USU_STLOGADO').val() === '1' ? 1 : 0, idlog, stMUP]
    }, function (data) {
        geraDadosGrafico(data, 'CameraBairro', '', 'divGraficoCameraBairro', FiltrarByBairro, 400, 0, 'barra', true);
        carregandoDiv('#divGraficoCameraBairro', false);
    });
}
function FiltrarByBairro(id) {
    idbai = id[1];
    selecionarValorCombo('GBA_CDBAIRROFILTRO', idbai);
    centralizarBairroById(idbai, 15);
}
function atualizarCameras() {
    stMUP = $("input[name=CAM_STMURALHAPAULISTAFILTRO]").is(':checked') ? 1 : 0;
    if (!$.fn.DataTable.isDataTable('#Camera_Listagem')) {
        montarCameras();
    } else {
        $('#Camera_Listagem').DataTable().ajax.reload();
    }
}
function montarCameras() {
    $('#Camera_Listagem').DataTable($.extend(true, {}, dataTablePadrao, {
        'ajax': {
            'url': Global.path + '/Gestao/Cameras/Camera/montarListaCamera',
            'data': function (d) {
                return $.extend({}, d, {
                    'args[]': [
                        $('#GBA_CDBAIRROFILTRO').val() === '' ? 0 : $('#GBA_CDBAIRROFILTRO').val(),
                        $('#STA_IDSTATUSFILTRO').val() === '' ? 0 : $('#STA_IDSTATUSFILTRO').val(),
                        $('#TCA_IDTIPOCAMERAFILTRO').val() === '' ? 0 : $('#TCA_IDTIPOCAMERAFILTRO').val(),
                        $('#criterioMapaIds').val(),
                        $('#USU_STLOGADO').val() === '1' ? 1 : 0,
                        $('#UOR_IDUNIDADEORGANIZACIONALFILTRO').val() === '' ? 0 : $('#UOR_IDUNIDADEORGANIZACIONALFILTRO').val(),
                        $('#LOG_CODLOGRADOURO').val() === '' ? 0 : $('#LOG_CODLOGRADOURO').val(),
                        stMUP
                    ]
                });
            }
        },
        'buttons': [{
            extend: 'colvis',
            text: '<span class="glyphicon glyphicon-menu-hamburger" aria-hidden="true"></span> Colunas'
        }, {
            text: '<span id="btn_pdf" class="glyphicon glyphicon-file" aria-hidden="true"></span> PDF',
            action: function () {
                $.Imprimir({
                    datatable: $('#Camera_Listagem').dataTable(),
                    title: 'Relatório de Câmeras',
                    notPrintable: [9],
                    sistema: 'SigSantosWeb',
                    uor: 'Secretaria Municipal de Planejamento e Inovação'
                });
            }
        }],
        'deferRender': true,
        'autoWidth': false,
        'order': [0, 'asc'],
        'columnDefs': [{
            'aTargets': [0, 1],
            'sWidth': '150px',
            'sClass': 'leftText'
        }, {
            'aTargets': [2],
            'sWidth': '150px',
            'sClass': 'leftText',
            'bVisible': false
        }, {
            'aTargets': [3, 4, 5, 6, 7],
            'sWidth': '150px',
            'sClass': 'leftText'
        }, {
            'aTargets': [8],
            'sWidth': '50px',
            'sClass': 'leftText'
        }, {
            'aTargets': [9],
            'sWidth': '5%',
            'bSortable': false,
            'bVisible': verificarAcessoCadastro(),
            'sClass': 'leftText',
            'mRender': function (data) {
                var value = data ? data : '';
                var botoes = '<button class="btnCentralizar btn btn-info" value="' + value + '" title="' + value + '"><span class="fa fa-map"></span>&nbsp;Centralizar</button>';
                if (verificarAcessoCadastro()) {
                    botoes += '<button class="btnEditar btn btn-info" value="' + value + '" title="' + value + '"><span class="fa fa-edit"></span>&nbsp;Editar</button>';
                }
                return botoes;
            }
        }],
        "fnInitComplete": function () {},
        'drawCallback': function () {
            $('#Camera_Listagem tbody .btnCentralizar').off().click(function () {
                var eu = $(this);
                $('#ID').val(eu.val());
                centralizarCamera($('#ID').val());
            });
            $('#Camera_Listagem tbody .btnEditar').off().click(function () {
                var eu = $(this);
                $('#ID').val(eu.val());
                $('#linkCadastro').click();
                exibirCadastroCamera();
            });
        },
        "rowCallback": function () {}
    }));
}
function exibirCadastroCamera() {
    $('#IDCAM').val($('#ID').val() == '' ? 0 : $('#ID').val());
    $.postJSON(Global.path + '/Gestao/Cameras/Camera/exibirCadastro', {
        args: [$('#IDCAM').val()]
    }, function (data) {
        selecionarValorCombo('LOG_CODLOGRADOURO1', data.IDLOG);
        montarComboLOGCruz(data.IDLOG, data.IDLOG2);
        selecionarValorCombo('GBA_CDBAIRRO', data.IDBAI);
        selecionarValorCombo('STA_IDSTATUS', data.IDSTA);
        selecionarValorCombo('TCA_IDTIPOCAMERA', data.IDTCA);
        $('#CAM_NUCAMERA').val(data.NUMERO);
        $('#CAM_NUIP1').val(data.IP.toString().substr(0, 3));
        $('#CAM_NUIP2').val(data.IP.toString().substr(3, 3));
        $('#CAM_NUIP3').val(data.IP.toString().substr(6, 3));
        $('#CAM_NUIP4').val(data.IP.toString().substr(9, 3));
        $('#CAM_DTINSTALACAO').val(data.DATAINSTALACAO);
        $('#CAM_DLOBSERVACAO').val(data.OBSERVACAO);
        $('#CAM_DLVISURL').val(data.IDURL);
        $('#CAM_DLSANTOSAOVIVO').val(data.DLSANTOSAOVIVO);
        $('#CAM_STSANTOSAOVIVO').prop('checked', data.STSANTOSAOVIVO == "1");
        $('#CAM_STVISUALIZACAO').prop('checked', data.IDVISUALIZACAO == "1");
        selecionarValorCombo('UOR_IDUNIDADEORGANIZACIONAL', data.IDUOR);
        selecionarValorCombo('CAM_STSENTIDOCAMERA', data.STSENTIDOCAMERA);
        selecionarValorCombo('TTN_IDTIPOTECNOLOGIA', data.IDTTN);
        $('#CAM_STTECNOLOGIAATIVA').prop('checked', data.TECNOLOGIAATIVA == "1");
        $('#CAM_DLMODELOCAMERA').val(data.MODELO);
        $('#CAM_STMURALHAPAULISTA').prop('checked', data.STMURALHAPAULISTA == "1");
    });
}
function atualizarCamerasCAD() {
    if (!$.fn.DataTable.isDataTable('#CameraCad_Listagem')) {
        montarCamerasCAD();
    } else {
        $('#CameraCad_Listagem').DataTable().ajax.reload();
    }
}
function montarCamerasCAD() {
    $('#CameraCad_Listagem').DataTable($.extend(true, {}, dataTablePadrao, {
        'ajax': {
            'url': Global.path + '/Gestao/Cameras/Camera/montarListaCamera',
            'data': function (d) {
                return $.extend({}, d, {
                    'args[]': ['', '', '', '', 1, '', '', '']
                });
            }
        },
        'buttons': [{
            extend: 'colvis',
            text: '<span class="glyphicon glyphicon-menu-hamburger" aria-hidden="true"></span> Colunas'
        }, {
            text: '<span id="btn_pdf" class="glyphicon glyphicon-file" aria-hidden="true"></span> PDF',
            action: function () {
                $.Imprimir({
                    datatable: $('#CameraCad_Listagem').dataTable(),
                    title: 'Relatório de Câmeras',
                    notPrintable: [9],
                    sistema: 'SigSantosWeb',
                    uor: 'Secretaria Municipal de Planejamento e Inovação'
                });
            }
        }],
        'deferRender': true,
        'autoWidth': false,
        'order': [0, 'asc'],
        'columnDefs': [{
            'aTargets': [0, 1],
            'sWidth': '150px',
            'sClass': 'leftText'
        }, {
            'aTargets': [2],
            'sWidth': '150px',
            'sClass': 'leftText',
            'bVisible': false
        }, {
            'aTargets': [3, 4, 5, 6, 7],
            'sWidth': '150px',
            'sClass': 'leftText'
        }, {
            'aTargets': [8],
            'sWidth': '50px',
            'sClass': 'leftText'
        }, {
            'aTargets': [9],
            'sWidth': '5%',
            'bSortable': false,
            'bVisible': verificarAcessoCadastro(),
            'sClass': 'leftText',
            'mRender': function (data) {
                var value = data ? data : '';
                var botoes = '';
                if (verificarAcessoCadastro()) {
                    botoes = '<button class="btnDetalhe btn btn-info" value="' + value + '" title="' + value + '"><span class="fa fa-edit"></span>&nbsp;Editar</button>';
                }
                return botoes;
            }
        }],
        "fnInitComplete": function () {},
        'drawCallback': function () {
            $('#CameraCad_Listagem tbody .btnDetalhe').off().click(function () {
                var eu = $(this);
                $('#ID').val(eu.val());
                exibirCadastroCamera();
            });
        },
        "rowCallback": function () {}
    }));
}
function novoCAM() {
    LimparTodosCampos('#divCamera');
    $('#X').val('');
    $('#Y').val('');
}
function salvarCAM() {
    var stCAM = $("input[name=CAM_STVISUALIZACAO]").is(':checked') ? 1 : 0;
    var stAoVivo = $("input[name=CAM_STSANTOSAOVIVO]").is(':checked') ? 1 : 0;
    $('#STVIVO').val(stAoVivo);
    var stTEC = $("input[name=CAM_STTECNOLOGIAATIVA]").is(':checked') ? 1 : 0;
    var stMUP = $("input[name=CAM_STMURALHAPAULISTA]").is(':checked') ? 1 : 0;
    if (validarCAM()) {
        var idLOGCruz = $('#LOG_CODLOGRADOURO2').val() === '' ? 0 : $('#LOG_CODLOGRADOURO2').val();
        $.post("/santosmapeada/Gestao/Cameras/Camera/salvarCadastro", {
            args: [
                $('#IDCAM').val(),
                $('#TCA_IDTIPOCAMERA').val(),
                $('#LOG_CODLOGRADOURO1').val(),
                $('#LOG_CODLOGRADOURO2').val(),
                $('#GBA_CDBAIRRO').val(),
                $('#CAM_DLOBSERVACAO').val(),
                $('#STA_IDSTATUS').val(),
                '000000000000',
                stCAM,
                $('#CAM_DLVISURL').val(),
                $('#CAM_NUCAMERA').val(),
                $('#CAM_DTINSTALACAO').val(),
                stAoVivo,
                $('#CAM_DLSANTOSAOVIVO').val(),
                $('#UOR_IDUNIDADEORGANIZACIONAL').val(),
                'T',
                $('#X').val().toString(),
                $('#Y').val().toString(),
                $('#CAM_DLMODELOCAMERA').val(),
                $('#TTN_IDTIPOTECNOLOGIA').val(),
                stTEC,
                stMUP
            ]
        }, function (data) {
            if (!isNaN(data)) {
                $('#IDCAM').val(data);
                mostrarMensagem('Sucesso', 'Câmera salva com sucesso');
                centralizarCamera($('#IDCAM').val());
                atualizarCamerasCAD();
                novoCAM();
                criarPonto = false;
            } else {
                mostrarMensagemErro('Erro', 'Erro ao salvar a câmera');
            }
        });
    } else {
        mostrarMensagemErro('Erro', 'Verifique os campos obrigatórios');
    }
}
function validarCAM() {
    return true;
}
function excluirCAM() {
    mostrarMensagemPergunta('Aviso', 'Deseja excluir esse Câmera ?<br/>');
    $('#btnSIM').off().click(function () {
        if ($('#IDCAM').val()) {
            $.post("/santosmapeada/Gestao/Cameras/Camera/excluirCadastro", {
                args: [$('#IDCAM').val()]
            }, function (data) {
                if (data === '1') {
                    mostrarMensagem('Sucesso', 'Câmera excluída com sucesso');
                    atualizarCamerasCAD();
                    CenterMap($('#X').val(), $('#Y').val(), map.getView().getZoom() + 1);
                    novoCAM();
                } else {
                    mostrarMensagemErro('Erro', 'Erro ao excluir o registro');
                }
            });
        }
    });
}
function mostrarAtributos(x, y, coordinate) {
    if (criarPonto == false) {
        if (verificarAcessoCadastro()) {
            $.postJSON(Global.path + '/GeoPostgres/Camera/listarCamera', {
                args: [x, y, $('#criterioMapa').val(), retornaZoom()]
            }, function (data) {
                if (data !== null) {
                    var listaIds = '';
                    $('#criterioMapaIds').val('');
                    for (i = 0; i < data.length; i++) {
                        listaIds += data[i]['idcam'] + ',';
                    }
                    listaIds += '0';
                    $('#criterioMapaIds').val(listaIds);
                    $('#linkRelatorios').click();
                }
            });
        }
    } else {
        if (verificarAcessoCadastro()) {
            mostrarMensagemPergunta('Aviso', 'Deseja criar uma câmera ?<br/>');
            $('#btnSIM').off().click(function () {
                $('#linkCadastro').click();
            });
        }
    }
}
function imprimirGraficos() {
    var args = '';
    args += "" + idbai + "-";
    args += "" + idsta + "-";
    args += "" + idtca + "-";
    args += '0-';
    args += "" + $('#USU_STLOGADO').val() === '1' ? 1 + "-" : 0 + "-";
    args += "" + idlog + "-";
    window.open("/santosmapeada/Gestao/Cameras/Camera/imprimirGrafico/" + args);
}
function exibirUOR() {
    $.postJSON(Global.path + '/Planejamento/UnidadeOrganizacional/UnidadeOrganizacional/ExibirCadastroEndereco', {
        args: [$('#UOR_IDUNIDADEORGANIZACIONAL').val()]
    }, function (data) {
        selecionarValorCombo('LOG_CODLOGRADOURO1', data.IDLOG);
        selecionarValorCombo('GBA_CDBAIRRO', data.IDGBA);
    });
}
function montarCamposTela() {
    if (tela == 0) {
        montarComboLOGCruz(0, 0);
        montarComboLOG1('comboLOG1', 'LOG_CODLOGRADOURO1');
        montarComboBAI('comboBAI', 'GBA_CDBAIRRO', true, false, false);
        montarComboUOR('comboUOR', 'UOR_IDUNIDADEORGANIZACIONAL', true, false, false);
        montarComboTCA();
        montarComboSTA();
        montarComboUOR('comboUORPesquisa', 'UOR_IDUNIDADEORGANIZACIONALFILTRO', true, false, true);
        montarComboTTN();
        $('#LOG_CODLOGRADOURO1').addClass('campoObrigatorio');
        $('#GBA_CDBAIRRO').addClass('campoObrigatorio');
        tela = 1;
    }
}
function centralizarCamera(id) {
    $.post("/santosmapeada/GeoPostgres/Camera/retornaCameraCentroide", {
        args: [id]
    }, function (data) {
        if (data !== '') {
            var coordenadas = data.toString().split(' ');
            CenterMap(coordenadas[0], coordenadas[1], 18);
        } else {
            mostrarMensagemErro('Erro', 'Câmera não espacializada');
        }
    });
}
function abrirCameraMapa(idCamera, coordenadas) {
    if (idCamera === undefined || idCamera === null || idCamera === '') return;
    fecharPreviewFlutuanteCamera();
    clearInterval(relogio);
    $('#ID').val(idCamera);
    carregou = false;
    numero = '';
    item = '';
    atualizandoImagem = false;
    requisicaoImagemCentral++;
    gravarAcessoCamera(idCamera);
    if ($('#popoverCameraCentral:visible').length === 0) {
        mostrarPopupCamera();
    } else {
        posicionarPopupCameraCentro();
    }
    carregarFotos();
    relogio = setInterval(carregarFotos, 1000);
}
function mostrarPopupCamera() {
    fecharPreviewFlutuanteCamera();
    var $popover = $('#popoverCameraCentral');
    if (!$popover.length) {
        $popover = $('<div id="popoverCameraCentral" class="popover top in" role="dialog" aria-label="Visualização da câmera"><div class="popover-content"></div></div>');
        $popover.find('.popover-content').html($('#divFotos').html());
        $popover.appendTo(document.body).on('click.cameraCentral', function (e) { e.stopPropagation(); });
    }
    $popover.css({display:'block', position:'fixed', zIndex:1060, margin:0, right:'auto', bottom:'auto', maxHeight:'90vh', overflowY:'auto'});
    posicionarPopupCameraCentro();
    atualizarEstadoFavorito();
    $(window).off('resize.cameraCentral').on('resize.cameraCentral', posicionarPopupCameraCentro);
}
function posicionarPopupCameraCentro() {
    var $popover = $('#popoverCameraCentral');
    var mapaElement = map.getTargetElement();
    if (!$popover.length || !mapaElement) return;
    var rect = mapaElement.getBoundingClientRect();
    $popover.css({position:'fixed', left: (rect.left + rect.width / 2) + 'px', top: (rect.top + rect.height / 2) + 'px', transform:'translate(-50%, -50%)', maxWidth: Math.max(1, Math.min(rect.width, window.innerWidth) - 16) + 'px', maxHeight: Math.max(1, Math.min(rect.height, window.innerHeight) - 16) + 'px'});
}
function fecharPopupCamera() {
    clearInterval(relogio);
    requisicaoImagemCentral++;
    $('#popoverCameraCentral').remove();
    $(window).off('resize.cameraCentral');
    if (popupCamera !== null) popupCamera.setPosition(undefined);
    carregou = false;
    numero = '';
    item = '';
    atualizandoImagem = false;
}
var consultaNumeroCameraEmAndamento = false;
function carregarFotos() {
    if (carregou === false) {
        if (consultaNumeroCameraEmAndamento) return;
        var idCameraSolicitada = $('#ID').val();
        if (!idCameraSolicitada) return;
        consultaNumeroCameraEmAndamento = true;
        $.ajax({
            url: Global.path + '/Gestao/Cameras/Camera/exibirNumero',
            type: 'POST',
            dataType: 'json',
            data: {args: [idCameraSolicitada]},
            global: false,
            cache: false,
            timeout: 10000,
            success: function (data) {
                if (!$('#popoverCameraCentral').length || String($('#ID').val()) !== String(idCameraSolicitada)) return;
                if (data && data.NUMERO) {
                    numero = String(data.NUMERO);
                    item = data.ITEM ? String(data.ITEM).toLowerCase() : '';
                    $('#textoCameraC, #textoCameraM').text(data.DESCRICAO);
                    $('#popoverCameraCentral:visible #textoCameraC, .popover:visible #textoCameraM').text(data.DESCRICAO);
                    carregou = true;
                    atualizarEstadoFavorito();
                    atualizarImagem();
                }
            },
            error: function (xhr) {
                console.error('Erro ao consultar câmera:', idCameraSolicitada, xhr.status);
            },
            complete: function () {
                consultaNumeroCameraEmAndamento = false;
            }
        });
    } else {
        atualizarImagem();
    }
}
function atualizarEstadoFavorito() {
    var favorito = item !== '' && localStorage.getItem(item) !== null;
    if (favorito) {
        $('#btnFavorito').removeClass('btn-warning').addClass('btn-info');
        $('#favCamera').addClass('glyphicon-star').removeClass('glyphicon-star-empty');
        $('.btnFavoritoCamera').addClass('favorita');
        $('.favCameraIcon').addClass('glyphicon-star').removeClass('glyphicon-star-empty');
        $('#popoverCameraCentral:visible .btnFavoritoCamera').addClass('favorita');
        $('#popoverCameraCentral:visible .favCameraIcon').addClass('glyphicon-star').removeClass('glyphicon-star-empty');
    } else {
        $('#btnFavorito').addClass('btn-warning').removeClass('btn-info');
        $('#favCamera').removeClass('glyphicon-star').addClass('glyphicon-star-empty');
        $('.btnFavoritoCamera').removeClass('favorita');
        $('.favCameraIcon').removeClass('glyphicon-star').addClass('glyphicon-star-empty');
        $('#popoverCameraCentral:visible .btnFavoritoCamera').removeClass('favorita');
        $('#popoverCameraCentral:visible .favCameraIcon').removeClass('glyphicon-star').addClass('glyphicon-star-empty');
    }
}
function atualizarImagem() {
    if (atualizandoImagem || !numero) return;
    var $popup = $('#popoverCameraCentral');
    if (!$popup.is(':visible')) return;
    var $imagens = $popup.find('img[id="imgFotoC"], img[id="imgFotoM"]');
    if (!$imagens.length) return;

    atualizandoImagem = true;
    var versao = ++requisicaoImagemCentral;
    var numeroAtual = numero;
    var timestamp = Date.now();
    var url = numeroAtual.replace(/\/$/, '') + '/' + timestamp;
    var novaImagem = new Image();
    var timeout;
    function finalizar(sucesso) {
        clearTimeout(timeout);
        novaImagem.onload = novaImagem.onerror = null;
        if (versao !== requisicaoImagemCentral) return;
        atualizandoImagem = false;
        if (sucesso && numeroAtual === numero && $popup.is(':visible')) {
            $imagens.attr('src', url);
            ultimoTimestamp = timestamp;
        }
    }
    novaImagem.onload = function () { finalizar(true); };
    novaImagem.onerror = function () { finalizar(false); };
    timeout = setTimeout(function () {
        finalizar(false);
        novaImagem.removeAttribute('src');
    }, 5000);
    novaImagem.src = url;
}
function gravarAcessoCamera(idCamera) {
    if (idCamera === undefined || idCamera === null || idCamera === '') return;
    $.ajax({
        url: Global.path + '/Gestao/Cameras/MapaCamera/gravarAcessoCamera',
        type: 'POST',
        data: {args: [idCamera]},
        global: false,
        cache: false
    });
}
function abrirTopCameras() {
    clearInterval(relogio);
    $('#fundoTopCameras').show();
    selecionarAbaCameras('top');
}
function fecharTopCameras() {
    $('#fundoTopCameras').hide();
    if ($('#ID').val() !== '' && numero !== '') {
        clearInterval(relogio);
        relogio = setInterval(carregarFotos, 1000);
    }
}
function selecionarAbaCameras(aba) {
    abaCamerasAtual = aba;
    $('.abaTopCamera').removeClass('ativa');
    if (aba === 'recentes') {
        $('#abaRecentes').addClass('ativa');
        carregarCamerasRecentes();
    } else if (aba === 'favoritas') {
        $('#abaFavoritas').addClass('ativa');
        carregarCamerasFavoritas();
    } else {
        abaCamerasAtual = 'top';
        $('#abaTop12').addClass('ativa');
        carregarCamerasMaisAcessadas();
    }
}
function atualizarPainelCameras() {
    selecionarAbaCameras(abaCamerasAtual);
}
function zerarDisponibilidadeCameras() {
    totalCamerasAoVivo = 0;
    totalCamerasIndisponiveis = 0;
    atualizarResumoDisponibilidade();
}
function atualizarResumoDisponibilidade() {
    $('#quantidadeAoVivoTop').html('<span class="fa fa-circle"></span>&nbsp;' + totalCamerasAoVivo + ' ao vivo');
    $('#quantidadeIndisponivelTop').text(totalCamerasIndisponiveis + ' indisponíveis');
}
function normalizarRespostaCameras(data) {
    if (data === null || data === undefined) {
        return {total: 0, cameras: []};
    }
    if ($.isArray(data)) {
        return {total: 0, cameras: data};
    }
    var cameras = [];
    if ($.isArray(data.CAMERAS)) {
        cameras = data.CAMERAS;
    } else if ($.isArray(data.cameras)) {
        cameras = data.cameras;
    } else if ($.isArray(data.DADOS)) {
        cameras = data.DADOS;
    }
    var total = 0;
    if (data.TOTAL !== undefined && data.TOTAL !== null) {
        total = parseInt(data.TOTAL, 10) || 0;
    } else if (data.total !== undefined && data.total !== null) {
        total = parseInt(data.total, 10) || 0;
    }
    return {total: total, cameras: cameras};
}
function carregarCamerasMaisAcessadas() {
    zerarDisponibilidadeCameras();
    $('#listaCamerasMaisAcessadas').html('<div id="mensagemMaisAcessadas"><span class="fa fa-spinner fa-spin"></span>&nbsp;Carregando...</div>');
    $.ajax({
        url: Global.path + '/Gestao/Cameras/MapaCamera/listarCamerasMaisAcessadas',
        type: 'POST',
        dataType: 'json',
        global: false,
        cache: false,
        success: function (data) {
            var resposta = normalizarRespostaCameras(data);
            var cameras = resposta.cameras;
            $('#totalVisualizacoesTop').text(resposta.total + (resposta.total === 1 ? ' visualização' : ' visualizações'));
            $('#listaCamerasMaisAcessadas').empty();
            if (cameras.length === 0) {
                $('#listaCamerasMaisAcessadas').html('<div id="mensagemMaisAcessadas">Ainda não existem acessos registrados.</div>');
                return;
            }
            for (var i = 0; i < cameras.length && i < 12; i++) {
                var idCamera = obterValorCamera(cameras[i], ['IDCAM', 'idcam', 'ID']);
                var acessos = obterValorCamera(cameras[i], ['ACESSOS', 'acessos', 'TOTAL']);
                if (idCamera !== null && idCamera !== '') {
                    criarEspacoPreviewCamera(idCamera, acessos, i, 'top', obterValorCamera(cameras[i], ['ULTIMOACESSO', 'ultimoAcesso']));
                }
            }
        },
        error: function () {
            $('#listaCamerasMaisAcessadas').html('<div id="mensagemMaisAcessadas">Não foi possível carregar as câmeras.</div>');
        }
    });
}
function carregarCamerasRecentes() {
    zerarDisponibilidadeCameras();
    $('#listaCamerasMaisAcessadas').html('<div id="mensagemMaisAcessadas"><span class="fa fa-spinner fa-spin"></span>&nbsp;Carregando...</div>');
    $.ajax({
        url: Global.path + '/Gestao/Cameras/MapaCamera/listarCamerasRecentes',
        type: 'POST',
        dataType: 'json',
        global: false,
        cache: false,
        success: function (data) {
            var resposta = normalizarRespostaCameras(data);
            var cameras = resposta.cameras;
            if (resposta.total > 0) {
                $('#totalVisualizacoesTop').text(resposta.total + (resposta.total === 1 ? ' visualização' : ' visualizações'));
            }
            $('#listaCamerasMaisAcessadas').empty();
            if (cameras.length === 0) {
                $('#listaCamerasMaisAcessadas').html('<div id="mensagemMaisAcessadas">Ainda não existem acessos recentes registrados.</div>');
                return;
            }
            for (var i = 0; i < cameras.length && i < 12; i++) {
                var idCamera = obterValorCamera(cameras[i], ['IDCAM', 'idcam', 'ID']);
                var acessos = obterValorCamera(cameras[i], ['ACESSOS', 'acessos']);
                var ultimoAcesso = obterValorCamera(cameras[i], ['ULTIMOACESSO', 'ultimoAcesso']);
                if (idCamera !== null && idCamera !== '') {
                    criarEspacoPreviewCamera(idCamera, acessos, i, 'recentes', ultimoAcesso);
                }
            }
        },
        error: function () {
            $('#listaCamerasMaisAcessadas').html('<div id="mensagemMaisAcessadas">Não foi possível carregar as câmeras recentes.</div>');
        }
    });
}
function carregarCamerasFavoritas() {
    zerarDisponibilidadeCameras();
    $('#listaCamerasMaisAcessadas').html('<div id="mensagemMaisAcessadas"><span class="fa fa-spinner fa-spin"></span>&nbsp;Carregando...</div>');
    $.ajax({
        url: Global.path + '/Gestao/Cameras/Camera/listarPontosCamerasSantosAoVivo',
        type: 'POST',
        dataType: 'json',
        global: false,
        cache: false,
        success: function (data) {
            $('#listaCamerasMaisAcessadas').empty();
            if (data === null || data === undefined || data.aaData === undefined || data.aaData.NUMERO === undefined) {
                $('#listaCamerasMaisAcessadas').html('<div id="mensagemMaisAcessadas">Não existem câmeras favoritas.</div>');
                return;
            }
            var indiceFavorito = 0;
            for (var i = 0; i < data.aaData.NUMERO.length; i++) {
                var urlCamera = data.aaData.NUMERO[i];
                if (urlCamera === null || urlCamera === undefined) continue;
                var chave = urlCamera.toString().toLowerCase();
                if (localStorage.getItem(chave) !== null) {
                    criarEspacoPreviewCamera(data.aaData.IDCAM[i], '', indiceFavorito, 'favoritas', '');
                    indiceFavorito++;
                }
            }
            if (indiceFavorito === 0) {
                $('#listaCamerasMaisAcessadas').html('<div id="mensagemMaisAcessadas">Você ainda não possui câmeras favoritas.</div>');
            }
        },
        error: function () {
            $('#listaCamerasMaisAcessadas').html('<div id="mensagemMaisAcessadas">Não foi possível carregar as câmeras favoritas.</div>');
        }
    });
}
function obterValorCamera(camera, campos) {
    if (camera === null || camera === undefined) return null;
    for (var i = 0; i < campos.length; i++) {
        if (camera[campos[i]] !== undefined && camera[campos[i]] !== null) {
            return camera[campos[i]];
        }
    }
    return null;
}
function criarEspacoPreviewCamera(idCamera, acessos, indice, tipo, ultimoAcesso) {
    var idContainer = 'topCamera_' + tipo + '_' + indice;
    var $container = $('<div></div>').attr('id', idContainer).addClass('cameraMaisAcessada').attr('data-idcamera', idCamera);
    if (tipo === 'top') {
        if (indice === 0) {
            $container.addClass('cameraMaisAcessadaPrimeiro');
        } else if (indice === 1) {
            $container.addClass('cameraMaisAcessadaSegundo');
        } else if (indice === 2) {
            $container.addClass('cameraMaisAcessadaTerceiro');
        }
    }
    var $carregando = $('<div></div>').addClass('cameraMaisAcessadaCarregando');
    var $icone = $('<span></span>').addClass('fa fa-spinner fa-spin');
    $carregando.append($icone);
    $container.append($carregando);
    $container.off('click').on('click', function (event) {
        event.preventDefault();
        event.stopPropagation();
        abrirCameraTop($(this).attr('data-idcamera'));
    });
    $('#listaCamerasMaisAcessadas').append($container);
    carregarPreviewCamera(idCamera, acessos, idContainer, indice, tipo, ultimoAcesso);
}
function carregarPreviewCamera(idCamera, acessos, idContainer, indice, tipo, ultimoAcesso) {
    $.ajax({
        url: Global.path + '/Gestao/Cameras/Camera/exibirNumero',
        type: 'POST',
        dataType: 'json',
        data: {args: [idCamera]},
        global: false,
        cache: false,
        success: function (data) {
            if (data !== null && data !== undefined && data.NUMERO !== undefined && data.NUMERO !== null && data.NUMERO !== '') {
                montarPreviewCamera(idContainer, idCamera, data, acessos, indice, tipo, ultimoAcesso);
            } else {
                montarPreviewCameraErro(idContainer, idCamera, acessos, indice, tipo, ultimoAcesso);
            }
        },
        error: function () {
            montarPreviewCameraErro(idContainer, idCamera, acessos, indice, tipo, ultimoAcesso);
        }
    });
}
function montarPreviewCamera(idContainer, idCamera, data, acessos, indice, tipo, ultimoAcesso) {
    var url = data.NUMERO.toString().replace(/\/$/, '');
    var src = url + '/' + new Date().getTime();
    var $imagemArea = $('<div></div>').addClass('cameraMaisAcessadaImagem');
    if (tipo === 'top') {
        var $posicao = $('<div></div>').addClass('cameraMaisAcessadaPosicao').text((indice + 1) + 'º');
        $imagemArea.append($posicao);
    }
    var $status = $('<div></div>').addClass('cameraStatusAoVivo').text('AO VIVO');
    var $imagem = $('<img>').attr('loading', 'lazy').attr('alt', data.DESCRICAO || 'Câmera on-line');
    $imagemArea.append($imagem).append($status);
    var $informacoes = $('<div></div>').addClass('cameraMaisAcessadaInformacoes');
    var $descricao = $('<div></div>').addClass('cameraMaisAcessadaDescricao').text(data.DESCRICAO || '');
    var $rodape = $('<div></div>').addClass('cameraMaisAcessadaRodape');
    if (tipo === 'favoritas') {
        $rodape.append($('<span></span>').addClass('cameraMaisAcessadaFavorito fa fa-star').attr('title', 'Favorita'));
    }
    if (tipo === 'recentes' && ultimoAcesso !== null && ultimoAcesso !== undefined && ultimoAcesso !== '') {
        $rodape.append($('<span></span>').addClass('cameraMaisAcessadaUltimoAcesso').text(formatarUltimoAcessoCamera(ultimoAcesso)));
    }
    if (tipo === 'top' && acessos !== null && acessos !== undefined && acessos !== '') {
        $rodape.append($('<span></span>').addClass('cameraMaisAcessadaContador').html('<span class="fa fa-eye"></span>&nbsp;' + acessos));
    }
    $informacoes.append($descricao).append($rodape);
    $('#' + idContainer).empty().append($imagemArea).append($informacoes);
    $imagem.one('load', function () {
        totalCamerasAoVivo++;
        atualizarResumoDisponibilidade();
    });
    $imagem.one('error', function () {
        totalCamerasIndisponiveis++;
        atualizarResumoDisponibilidade();
        $status.removeClass('cameraStatusAoVivo').addClass('cameraMaisAcessadaIndisponivel').text('INDISPONÍVEL');
        $(this).off('error').attr('src', Global.path + '/css/img/erro_camera.png');
    });
    $imagem.attr('src', src);
}
function montarPreviewCameraErro(idContainer, idCamera, acessos, indice, tipo, ultimoAcesso) {
    totalCamerasIndisponiveis++;
    atualizarResumoDisponibilidade();
    var $imagemArea = $('<div></div>').addClass('cameraMaisAcessadaImagem');
    if (tipo === 'top') {
        $imagemArea.append($('<div></div>').addClass('cameraMaisAcessadaPosicao').text((indice + 1) + 'º'));
    }
    var $imagem = $('<img>').attr('src', Global.path + '/css/img/erro_camera.png').attr('alt', 'Câmera indisponível');
    var $status = $('<div></div>').addClass('cameraMaisAcessadaIndisponivel').text('INDISPONÍVEL');
    $imagemArea.append($imagem).append($status);
    var $informacoes = $('<div></div>').addClass('cameraMaisAcessadaInformacoes');
    var $descricao = $('<div></div>').addClass('cameraMaisAcessadaDescricao').text('Câmera indisponível');
    var $rodape = $('<div></div>').addClass('cameraMaisAcessadaRodape');
    if (tipo === 'favoritas') {
        $rodape.append($('<span></span>').addClass('cameraMaisAcessadaFavorito fa fa-star'));
    }
    if (tipo === 'recentes' && ultimoAcesso !== null && ultimoAcesso !== undefined && ultimoAcesso !== '') {
        $rodape.append($('<span></span>').addClass('cameraMaisAcessadaUltimoAcesso').text(formatarUltimoAcessoCamera(ultimoAcesso)));
    }
    if (tipo === 'top' && acessos !== null && acessos !== undefined && acessos !== '') {
        $rodape.append($('<span></span>').addClass('cameraMaisAcessadaContador').html('<span class="fa fa-eye"></span>&nbsp;' + acessos));
    }
    $informacoes.append($descricao).append($rodape);
    $('#' + idContainer).empty().append($imagemArea).append($informacoes);
}
function formatarUltimoAcessoCamera(valor) {
    if (valor === null || valor === undefined || valor === '') return '';
    var texto = valor.toString();
    if (texto.length >= 16 && texto.indexOf('-') !== -1) {
        var data = texto.substr(0, 10).split('-');
        var hora = texto.substr(11, 5);
        if (data.length === 3) {
            return data[2] + '/' + data[1] + '/' + data[0] + ' ' + hora;
        }
    }
    return texto;
}
function abrirCameraTop(idCamera) {
    if (idCamera === undefined || idCamera === null || idCamera === '') return;
    clearInterval(relogio);
    $('#fundoTopCameras').hide();
    $('#ID').val(idCamera);
    carregou = false;
    numero = '';
    item = '';
    atualizandoImagem = false;
    requisicaoImagemCentral++;
    gravarAcessoCamera(idCamera);
    if ($('#popoverCameraCentral:visible').length === 0) {
        mostrarPopupCamera();
    }
    carregarFotos();
    setTimeout(function () {
        posicionarPopupCameraCentro();
    }, 10);
    relogio = setInterval(carregarFotos, 1000);
}
function criarEspacoPreviewTopCamera(idCamera, acessos, indice) {
    criarEspacoPreviewCamera(idCamera, acessos, indice, 'top', '');
}
function carregarPreviewTopCamera(idCamera, acessos, idContainer) {
    var partes = idContainer.split('_');
    var indice = partes.length > 1 ? parseInt(partes[partes.length - 1], 10) : 0;
    if (isNaN(indice)) indice = 0;
    carregarPreviewCamera(idCamera, acessos, idContainer, indice, 'top', '');
}
function montarImagemTopCamera(idContainer, urlImagem, acessos) {
    var idCamera = $('#' + idContainer).attr('data-idcamera');
    $.ajax({
        url: Global.path + '/Gestao/Cameras/Camera/exibirNumero',
        type: 'POST',
        dataType: 'json',
        data: {args: [idCamera]},
        global: false,
        cache: false,
        success: function (data) {
            var partes = idContainer.split('_');
            var indice = partes.length > 1 ? parseInt(partes[partes.length - 1], 10) : 0;
            if (isNaN(indice)) indice = 0;
            montarPreviewCamera(idContainer, idCamera, data, acessos, indice, 'top', '');
        }
    });
}
function montarImagemErroTopCamera(idContainer, acessos) {
    var idCamera = $('#' + idContainer).attr('data-idcamera');
    var partes = idContainer.split('_');
    var indice = partes.length > 1 ? parseInt(partes[partes.length - 1], 10) : 0;
    if (isNaN(indice)) indice = 0;
    montarPreviewCameraErro(idContainer, idCamera, acessos, indice, 'top', '');
}
function configurarInterfacePublica() {
    if (verificarAcessoCadastro()) {
        $('#barraPublicaCameras').hide();
        return;
    }
    $('#barraPublicaCameras').css('display', 'flex');
    marcarBotaoInterfacePublica('cameras');
}
function marcarBotaoInterfacePublica(aba) {
    $('#btnPublicoCameras,#btnPublicoTop12,#btnPublicoFavoritas,#btnPublicoRecentes').removeClass('ativo');
    if (aba === 'top') {
        $('#btnPublicoTop12').addClass('ativo');
    } else if (aba === 'favoritas') {
        $('#btnPublicoFavoritas').addClass('ativo');
    } else if (aba === 'recentes') {
        $('#btnPublicoRecentes').addClass('ativo');
    } else {
        $('#btnPublicoCameras').addClass('ativo');
    }
}
function atualizarTotalInterfacePublica(total) {
    total = parseInt(total, 10);
    if (isNaN(total)) total = 0;
    $('#totalPublicoCameras').text(total + (total === 1 ? ' câmera disponível' : ' câmeras disponíveis'));
}
function exibirMapaPublico() {
    marcarBotaoInterfacePublica('cameras');
    $('#fundoTopCameras').hide();
    if ($('#ID').val() !== '' && numero !== '') {
        clearInterval(relogio);
        relogio = setInterval(carregarFotos, 1000);
    }
}
function abrirPainelPublico(aba) {
    if (aba !== 'top' && aba !== 'favoritas' && aba !== 'recentes') aba = 'top';
    marcarBotaoInterfacePublica(aba);
    clearInterval(relogio);
    $('#fundoTopCameras').show();
    selecionarAbaCameras(aba);
}
function atualizarInterfacePublica() {
    if (verificarAcessoCadastro()) return;
    $('#btnPublicoAtualizar .fa').addClass('fa-spin');
    criarPontosCameras();
    if ($('#fundoTopCameras').is(':visible')) atualizarPainelCameras();
    setTimeout(function () {
        $('#btnPublicoAtualizar .fa').removeClass('fa-spin');
    }, 700);
}
var todasCamerasCluster = [];
var somenteFavoritasCluster = false;
var camadaRadialCameras = null;
var fonteRadialCameras = null;
var fonteClusterCameras = null;
var estilosClusterCameras = {};
var eventoResolucaoClusterCameras = null;
var configuracaoVisualClusterCameras = null;
var interfaceClusterCamerasInicializada = false;
function criarPontosCameras() {
    var features = [];
    $.ajax({
        url: Global.path + '/Gestao/Cameras/Camera/listarPontosCamerasSantosAoVivo',
        type: 'POST',
        dataType: 'json',
        global: false,
        cache: false,
        success: function (data) {
            if (!data || !data.aaData || !data.aaData.NUMERO) {
                console.error('Resposta inválida ao consultar câmeras:', data);
                return;
            }
            var dados = data.aaData;
            var total = dados.NUMERO.length;
            var ignorados = 0;
            atualizarTotalInterfacePublica(total);
            for (var i = 0; i < total; i++) {
                try {
                    if (dados.X[i] === null || dados.Y[i] === null || dados.X[i] === undefined || dados.Y[i] === undefined) {
                        ignorados++;
                        continue;
                    }
                    var longitude = parseFloat(String(dados.X[i]).replace(',', '.'));
                    var latitude = parseFloat(String(dados.Y[i]).replace(',', '.'));
                    if (!isFinite(longitude) || !isFinite(latitude)) {
                        ignorados++;
                        continue;
                    }
                    var coordenadas = ol.proj.transform(ol.proj.transform([longitude, latitude], 'EPSG:29193', 'EPSG:31983'), 'EPSG:31983', 'EPSG:3857');
                    if (!isFinite(coordenadas[0]) || !isFinite(coordenadas[1])) {
                        ignorados++;
                        continue;
                    }
                    features.push(new ol.Feature({
                        geometry: new ol.geom.Point(coordenadas),
                        numero: dados.NUMERO[i],
                        idcam: dados.IDCAM[i]
                    }));
                } catch (e) {
                    ignorados++;
                    console.error('Erro na câmera ' + i, dados.IDCAM[i], e);
                }
            }
            console.log('Câmeras recebidas:', total, '| Pontos criados:', features.length, '| Registros ignorados:', ignorados);
            fecharRadialCameras();
            if (vectorLayer !== null) map.removeLayer(vectorLayer);
            if (fonteClusterCameras !== null && typeof fonteClusterCameras.setSource === 'function') {
                fonteClusterCameras.setSource(null);
            }
            todasCamerasCluster = features;
            vectorSource = new ol.source.Vector({
                features: features.filter(function (f) {
                    return !somenteFavoritasCluster || cameraClusterFavorita(f);
                })
            });
            fonteClusterCameras = new ol.source.Cluster({
                distance: 48,
                source: vectorSource
            });
            estilosClusterCameras = {};
            configuracaoVisualClusterCameras = null;
            vectorLayer = new ol.layer.Vector({
                source: fonteClusterCameras,
                style: estiloClusterCamera
            });
            vectorLayer.setZIndex(100);
            map.addLayer(vectorLayer);
            atualizarContagemAreaCameras();
            montarLegendaClusterCameras();
            inicializarInterfaceClusterCameras();
            if (elementoPopupCamera === null) elementoPopupCamera = document.getElementById('popup');
            if (popupCamera === null) {
                popupCamera = new ol.Overlay({
                    element: elementoPopupCamera,
                    positioning: 'bottom-center',
                    stopEvent: true,
                    offset: [0, -50]
                });
                map.addOverlay(popupCamera);
            }
            if (eventoCliqueCameras === null) {
                eventoCliqueCameras = map.on('click', function (evt) {
                    if (evt.originalEvent && $(evt.originalEvent.target).closest('#popoverCameraCentral').length) return;
                    var feature = map.forEachFeatureAtPixel(evt.pixel, function (feature, layer) {
                        return layer === vectorLayer || (layer === camadaRadialCameras && feature.get('cameraOriginal')) ? feature : null;
                    });
                    if (feature) {
                        var original = feature.get('cameraOriginal');
                        fecharRadialCameras();
                        if (original) {
                            fecharListaClusterCameras();
                            abrirCameraMapa(original.get('idcam'), original.getGeometry().getCoordinates());
                            return;
                        }
                        var cameras = feature.get('features') || [feature];
                        fecharListaClusterCameras();
                        if (cameras.length === 1) {
                            abrirCameraMapa(cameras[0].get('idcam'), cameras[0].getGeometry().getCoordinates());
                        } else {
                            fecharPopupCamera();
                            abrirAgrupamentoCameras(cameras, feature.getGeometry().getCoordinates());
                        }
                        return;
                    }
                    fecharRadialCameras();
                    fecharPopupCamera();
                    fecharListaClusterCameras();
                });
            }
            if (eventoMouseCameras === null) {
                var $target = $(map.getTargetElement());
                eventoMouseCameras = $(map.getViewport()).on('mousemove.cameraSantos', function (e) {
                    var pixel = map.getEventPixel(e.originalEvent);
                    var hit = map.forEachFeatureAtPixel(pixel, function (feature, layer) {
                        return layer === vectorLayer || (layer === camadaRadialCameras && !!feature.get('cameraOriginal'));
                    });
                    $target.toggleClass('camera-cluster-cursor', !!hit);
                }).on('mouseleave.cameraSantos', function () {
                    $target.removeClass('camera-cluster-cursor');
                });
            }
            if (eventoResolucaoClusterCameras === null) {
                eventoResolucaoClusterCameras = map.getView().on('change:resolution', function () {
                    fecharRadialCameras();
                    ajustarDistanciaClusterCameras();
                    fecharListaClusterCameras();
                });
            }
            ajustarDistanciaClusterCameras();
        },
        error: function (xhr, status, erro) {
            console.error('Falha ao carregar pontos das câmeras:', xhr.status, status, erro);
        }
    });
}
function inicializarInterfaceClusterCameras() {
    if (interfaceClusterCamerasInicializada) return;
    interfaceClusterCamerasInicializada = true;
    $('#legendaClusterCameras,#listaClusterCameras').off('.clusterCameras').on('click.clusterCameras mousedown.clusterCameras touchstart.clusterCameras dblclick.clusterCameras wheel.clusterCameras', function (e) {
        e.stopPropagation();
    });
    $('#tituloLegendaCluster').off('click.clusterCameras').on('click.clusterCameras', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var aberto = $(this).attr('aria-expanded') === 'true';
        definirEstadoLegendaClusterCameras(!aberto);
    });
    $('#fecharListaClusterCameras').off('click.clusterCameras').on('click.clusterCameras', function (e) {
        e.preventDefault();
        e.stopPropagation();
        fecharListaClusterCameras();
    });
    $(document).off('keydown.clusterCameras').on('keydown.clusterCameras', function (e) {
        if (e.which === 27) {
            fecharListaClusterCameras();
            fecharRadialCameras();
        }
    });
    definirEstadoLegendaClusterCameras(false);
    map.on('moveend', function () {
        fecharRadialCameras();
        atualizarContagemAreaCameras();
    });
    $('#filtroTodasCameras,#filtroFavoritasCameras').off('click.clusterCameras').on('click.clusterCameras', function (e) {
        e.preventDefault();
        e.stopPropagation();
        somenteFavoritasCluster = this.id === 'filtroFavoritasCameras';
        aplicarFiltroClusterCameras();
    });
}
function definirEstadoLegendaClusterCameras(aberto) {
    $('#conteudoLegendaCluster').toggleClass('camera-cluster-oculto', !aberto);
    $('#tituloLegendaCluster').attr('aria-expanded', aberto ? 'true' : 'false');
    $('#setaLegendaCluster').toggleClass('fa-chevron-up', aberto).toggleClass('fa-chevron-down', !aberto);
}
function obterConfiguracaoVisualClusterCameras() {
    if (configuracaoVisualClusterCameras !== null) return configuracaoVisualClusterCameras;
    var css = window.getComputedStyle(document.documentElement);
    function valor(nome, padrao) {
        return css.getPropertyValue('--camera-cluster-' + nome).trim() || padrao;
    }
    function numero(nome, padrao) {
        var resultado = parseFloat(valor(nome, padrao));
        return isFinite(resultado) ? resultado : padrao;
    }
    configuracaoVisualClusterCameras = {
        azulClaro: valor('azul-claro', '#42A5F5'),
        azul: valor('azul', '#1976D2'),
        azulEscuro: valor('azul-escuro', '#0754A5'),
        verdeClaro: valor('verde-claro', '#43C97A'),
        verde: valor('verde', '#19A653'),
        verdeEscuro: valor('verde-escuro', '#087B38'),
        branco: valor('branco', '#FFFFFF'),
        sombra: valor('sombra', 'rgba(0,30,65,0.35)'),
        halo: valor('halo', 'rgba(25,118,210,0.12)'),
        brilho: valor('brilho', 'rgba(255,255,255,0.25)'),
        sombraTexto: valor('sombra-texto', 'rgba(0,0,0,0.20)'),
        raioIndividual: numero('raio-individual', 16),
        raioPequeno: numero('raio-pequeno', 17),
        raioMedio: numero('raio-medio', 21),
        raioGrande: numero('raio-grande', 26),
        raioMaior: numero('raio-maior', 32),
        raioMaximo: numero('raio-maximo', 37),
        raioFavorita: numero('raio-favorita', 11),
        raioFavoritas: numero('raio-favoritas', 13),
        raioFavoritasMaximo: numero('raio-favoritas-maximo', 15),
        borda: numero('borda', 3),
        bordaIndividual: numero('borda-individual', 2.5),
        bordaFavorita: numero('borda-favorita', 2.5),
        fonte: valor('fonte', 'Arial'),
        fonteTotal: numero('fonte-total', 19),
        fonteTotalGrande: numero('fonte-total-grande', 17),
        fonteFavoritas: numero('fonte-favoritas', 13),
        fonteFavoritasGrande: numero('fonte-favoritas-grande', 11),
        tamanhoCanvas: numero('tamanho-canvas', 112),
        escalaCanvas: numero('escala-canvas', 2)
    };
    return configuracaoVisualClusterCameras;
}
function cameraClusterFavorita(feature) {
    var numeroCamera = feature.get('numero');
    if (numeroCamera === null || numeroCamera === undefined) return false;
    try {
        return localStorage.getItem(String(numeroCamera).toLowerCase()) !== null;
    } catch (e) {
        return false;
    }
}
function estiloClusterCamera(feature) {
    var cameras = feature.get('features') || [feature];
    var quantidade = cameras.length;
    var favoritas = 0;
    for (var i = 0; i < quantidade; i++) {
        if (cameraClusterFavorita(cameras[i])) favoritas++;
    }
    return obterEstiloClusterCamera(quantidade, favoritas);
}
function obterEstiloClusterCamera(quantidade, favoritas) {
    var chave = quantidade + '_' + favoritas;
    if (estilosClusterCameras[chave]) return estilosClusterCameras[chave];
    var configuracao = obterConfiguracaoVisualClusterCameras();
    var canvas = gerarSimboloClusterCamera(quantidade, favoritas);
    var estilo = new ol.style.Style({
        image: new ol.style.Icon({
            img: canvas,
            imgSize: [canvas.width, canvas.height],
            anchor: [0.5, 0.5],
            scale: 1 / configuracao.escalaCanvas,
            opacity: 1
        }),
        zIndex: quantidade === 1 ? 100 : 200 + quantidade
    });
    estilosClusterCameras[chave] = estilo;
    return estilo;
}
function obterRaioClusterCamera(quantidade, configuracao) {
    if (quantidade === 1) return configuracao.raioIndividual;
    if (quantidade >= 80) return configuracao.raioMaximo;
    if (quantidade >= 50) return configuracao.raioMaior;
    if (quantidade >= 20) return configuracao.raioGrande;
    if (quantidade >= 10) return configuracao.raioMedio;
    return configuracao.raioPequeno;
}
function obterRaioFavoritasClusterCamera(favoritas, configuracao) {
    if (favoritas >= 100) return configuracao.raioFavoritasMaximo;
    if (favoritas >= 10) return configuracao.raioFavoritas;
    return configuracao.raioFavorita;
}
function gerarSimboloClusterCamera(quantidade, favoritas) {
    var configuracao = obterConfiguracaoVisualClusterCameras();
    var canvas = document.createElement('canvas');
    var tamanho = configuracao.tamanhoCanvas;
    var escala = configuracao.escalaCanvas;
    canvas.width = tamanho * escala;
    canvas.height = tamanho * escala;
    var ctx = canvas.getContext('2d');
    ctx.scale(escala, escala);
    var centro = tamanho / 2;
    var raio = obterRaioClusterCamera(quantidade, configuracao);
    if (quantidade === 1) {
        desenharCirculoClusterCamera(ctx, centro, centro, raio, favoritas === 1, configuracao.bordaIndividual, configuracao);
        desenharIconeClusterCamera(ctx, centro, centro, configuracao);
    } else {
        ctx.beginPath();
        ctx.arc(centro, centro, raio + 5, 0, Math.PI * 2);
        ctx.fillStyle = configuracao.halo;
        ctx.fill();
        desenharCirculoClusterCamera(ctx, centro, centro, raio, false, configuracao.borda, configuracao);
        desenharTextoClusterCamera(ctx, quantidade, centro, centro, quantidade >= 100 ? configuracao.fonteTotalGrande : configuracao.fonteTotal, configuracao);
        if (favoritas > 0) {
            var raioFavorita = obterRaioFavoritasClusterCamera(favoritas, configuracao);
            var xFavorita = centro + raio * 0.76;
            var yFavorita = centro - raio * 0.76;
            desenharCirculoClusterCamera(ctx, xFavorita, yFavorita, raioFavorita, true, configuracao.bordaFavorita, configuracao);
            desenharTextoClusterCamera(ctx, favoritas, xFavorita, yFavorita, favoritas >= 100 ? configuracao.fonteFavoritasGrande : configuracao.fonteFavoritas, configuracao);
        }
    }
    return canvas;
}
function desenharCirculoClusterCamera(ctx, x, y, raio, verde, borda, configuracao) {
    ctx.save();
    ctx.shadowColor = configuracao.sombra;
    ctx.shadowBlur = 5;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 3;
    var gradiente = ctx.createLinearGradient(x, y - raio, x, y + raio);
    gradiente.addColorStop(0, verde ? configuracao.verdeClaro : configuracao.azulClaro);
    gradiente.addColorStop(0.45, verde ? configuracao.verde : configuracao.azul);
    gradiente.addColorStop(1, verde ? configuracao.verdeEscuro : configuracao.azulEscuro);
    ctx.beginPath();
    ctx.arc(x, y, raio, 0, Math.PI * 2);
    ctx.fillStyle = gradiente;
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, raio, 0, Math.PI * 2);
    ctx.strokeStyle = configuracao.branco;
    ctx.lineWidth = borda;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, raio - 3, Math.PI * 1.12, Math.PI * 1.88);
    ctx.strokeStyle = configuracao.brilho;
    ctx.lineWidth = 1.3;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
}
function desenharTextoClusterCamera(ctx, texto, x, y, fonte, configuracao) {
    ctx.save();
    ctx.font = 'bold ' + fonte + 'px ' + configuracao.fonte;
    ctx.fillStyle = configuracao.branco;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = configuracao.sombraTexto;
    ctx.shadowBlur = 2;
    ctx.shadowOffsetY = 1;
    ctx.fillText(String(texto), x, y + 0.5);
    ctx.restore();
}
function desenharIconeClusterCamera(ctx, x, y, configuracao) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = configuracao.branco;
    ctx.beginPath();
    ctx.moveTo(-9, -6);
    ctx.lineTo(2, -6);
    ctx.quadraticCurveTo(4, -6, 4, -4);
    ctx.lineTo(4, 4);
    ctx.quadraticCurveTo(4, 6, 2, 6);
    ctx.lineTo(-9, 6);
    ctx.quadraticCurveTo(-11, 6, -11, 4);
    ctx.lineTo(-11, -4);
    ctx.quadraticCurveTo(-11, -6, -9, -6);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(6, -3);
    ctx.lineTo(11, -6);
    ctx.lineTo(11, 6);
    ctx.lineTo(6, 3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}
function ajustarDistanciaClusterCameras() {
    if (fonteClusterCameras === null) return;
    var zoom = map.getView().getZoom();
    var distancia = 48;
    if (zoom >= 15) distancia = 42;
    if (zoom >= 16) distancia = 38;
    if (zoom >= 17) distancia = 34;
    if (zoom >= 18) distancia = 32;
    if (fonteClusterCameras.getDistance() !== distancia) {
        fonteClusterCameras.setDistance(distancia);
    }
}
function abrirAgrupamentoCameras(cameras, coordenadas) {
    fecharListaClusterCameras();
    var view = map.getView();
    var zoom = view.getZoom();
    var maxZoom = view.getMaxZoom();
    var extent = ol.extent.createEmpty();
    for (var i = 0; i < cameras.length; i++) {
        ol.extent.extend(extent, cameras[i].getGeometry().getExtent());
    }
    var largura = ol.extent.getWidth(extent);
    var altura = ol.extent.getHeight(extent);
    var resolucao = view.getResolution();
    var distanciaPixels = Math.max(largura, altura) / resolucao;
    if (distanciaPixels > 8 && zoom < maxZoom) {
        var tamanhoMapa = map.getSize();
        var resolucaoNecessaria = Math.max(largura / Math.max(tamanhoMapa[0] - 120, 100), altura / Math.max(tamanhoMapa[1] - 120, 100));
        var zoomDestino = view.getZoomForResolution(resolucaoNecessaria);
        if (!isFinite(zoomDestino)) zoomDestino = zoom + 2;
        zoomDestino = Math.min(maxZoom, Math.max(zoom + 1, Math.min(zoom + 3, zoomDestino)));
        view.animate({
            center: ol.extent.getCenter(extent),
            zoom: zoomDestino,
            duration: 350
        });
        return;
    }
    if (!abrirRadialCameras(cameras, coordenadas)) {
        mostrarListaClusterCameras(cameras, coordenadas);
    }
}
function mostrarListaClusterCameras(cameras, coordenadas) {
    fecharListaClusterCameras();
    var $painel = $('#listaClusterCameras');
    var $lista = $('#conteudoListaClusterCameras');
    $('#tituloListaClusterCameras').text(cameras.length + ' câmeras neste local');
    $lista.empty();
    for (var i = 0; i < cameras.length; i++) {
        (function (camera) {
            var favorita = cameraClusterFavorita(camera);
            var idCamera = camera.get('idcam');
            var $linha = $('#modeloLinhaClusterCamera').children('.camera-cluster-painel-linha').first().clone();
            var $texto = $linha.find('.camera-cluster-painel-texto');
            $linha.toggleClass('camera-cluster-favorita', favorita);
            $texto.text('Câmera ' + idCamera);
            $linha.on('click.clusterCameras', function (e) {
                e.preventDefault();
                e.stopPropagation();
                fecharListaClusterCameras();
                abrirCameraMapa(idCamera, camera.getGeometry().getCoordinates());
            });
            $lista.append($linha);
            $.ajax({
                url: Global.path + '/Gestao/Cameras/Camera/exibirNumero',
                type: 'POST',
                dataType: 'json',
                data: {args: [idCamera]},
                global: false,
                cache: false,
                success: function (data) {
                    if (data && data.DESCRICAO) {
                        $texto.text(data.DESCRICAO);
                    }
                }
            });
        })(cameras[i]);
    }
    $painel.removeClass('camera-cluster-oculto');
}
function fecharListaClusterCameras() {
    $('#listaClusterCameras').addClass('camera-cluster-oculto');
    $('#conteudoListaClusterCameras').empty();
}
function montarLegendaClusterCameras() {
    if (verificarAcessoCadastro()) {
        $('#legendaClusterCameras').addClass('camera-cluster-oculto');
        return;
    }
    atualizarSimboloLegendaClusterCamera('simboloClusterTotal', 25, 0);
    atualizarSimboloLegendaClusterCamera('simboloClusterFavoritas', 42, 3);
    atualizarSimboloLegendaClusterCamera('simboloCameraIndividual', 1, 0);
    atualizarSimboloLegendaClusterCamera('simboloCameraFavorita', 1, 1);
    $('#legendaClusterCameras').removeClass('camera-cluster-oculto');
}
function atualizarSimboloLegendaClusterCamera(id, quantidade, favoritas) {
    var canvas = gerarSimboloClusterCamera(quantidade, favoritas);
    $('#' + id).attr('src', canvas.toDataURL('image/png'));
}
function atualizarFavoritosClusterCameras() {
    estilosClusterCameras = {};
    fecharRadialCameras();
    if (somenteFavoritasCluster) {
        atualizarFonteFiltroClusterCameras();
    }
    atualizarContagemAreaCameras();
    if (vectorLayer !== null) vectorLayer.changed();
}
function atualizarVisualClusterCameras() {
    configuracaoVisualClusterCameras = null;
    estilosClusterCameras = {};
    fecharRadialCameras();
    montarLegendaClusterCameras();
    if (vectorLayer !== null) vectorLayer.changed();
}
function gravarFavorito() {
    if (item === '') return;
    if (localStorage.getItem(item) !== null) {
        localStorage.removeItem(item);
        mostrarMensagem('Sucesso', 'Favorito removido com sucesso');
    } else {
        localStorage.setItem(item, item);
        mostrarMensagem('Sucesso', 'Favorito salvo com sucesso');
    }
    atualizarEstadoFavorito();
    atualizarFavoritosClusterCameras();
    if ($('#fundoTopCameras').is(':visible') && abaCamerasAtual === 'favoritas') {
        carregarCamerasFavoritas();
    }
}
function atualizarContagemAreaCameras() {
    if (typeof map === 'undefined' || !map || !map.getSize()) return;
    var extent = map.getView().calculateExtent(map.getSize());
    var total = 0;
    var favoritas = 0;
    todasCamerasCluster.forEach(function (f) {
        if (ol.extent.containsCoordinate(extent, f.getGeometry().getCoordinates())) {
            total++;
            if (cameraClusterFavorita(f)) favoritas++;
        }
    });
    $('#totalAreaCameras').text(total);
    $('#totalAreaFavoritas').text(favoritas);
}
function atualizarFonteFiltroClusterCameras() {
    if (vectorSource && fonteClusterCameras) {
        var features = todasCamerasCluster.filter(function (f) {
            return !somenteFavoritasCluster || cameraClusterFavorita(f);
        });
        vectorSource.clear();
        vectorSource.addFeatures(features);
    }
}
function aplicarFiltroClusterCameras() {
    fecharRadialCameras();
    fecharListaClusterCameras();
    fecharPopupCamera();
    marcarBotaoInterfacePublica('cameras');
    $('#fundoTopCameras').hide();
    $('#filtroTodasCameras').toggleClass('ativo', !somenteFavoritasCluster).attr('aria-pressed', String(!somenteFavoritasCluster));
    $('#filtroFavoritasCameras').toggleClass('ativo', somenteFavoritasCluster).attr('aria-pressed', String(somenteFavoritasCluster));
    atualizarFonteFiltroClusterCameras();
    atualizarContagemAreaCameras();
}
function fecharRadialCameras() {
    if (camadaRadialCameras !== null) {
        map.removeLayer(camadaRadialCameras);
        camadaRadialCameras = null;
        fonteRadialCameras = null;
    }
}
function abrirRadialCameras(cameras, coordenadas) {
    fecharRadialCameras();
    if (cameras.length > 12 || cameras.length < 2) return false;
    var centro = map.getPixelFromCoordinate(coordenadas);
    var tamanho = map.getSize();
    if (!centro || !tamanho) return false;
    var raio = Math.max(48, 42 / (2 * Math.sin(Math.PI / cameras.length)));
    if (centro[0] < raio + 20 || centro[1] < raio + 20 || centro[0] > tamanho[0] - raio - 20 || centro[1] > tamanho[1] - raio - 20) {
        return false;
    }
    var features = [];
    var css = window.getComputedStyle(document.documentElement);
    var corLinha = css.getPropertyValue('--camera-radial-linha').trim() || '#1976D2';
    var estiloLinha = new ol.style.Style({
        stroke: new ol.style.Stroke({
            color: corLinha,
            width: 2,
            lineDash: [4, 4]
        }),
        zIndex: 1
    });
    cameras.forEach(function (camera, i) {
        var angulo = -Math.PI / 2 + 2 * Math.PI * i / cameras.length;
        var destino = map.getCoordinateFromPixel([
            centro[0] + raio * Math.cos(angulo),
            centro[1] + raio * Math.sin(angulo)
        ]);
        var linha = new ol.Feature({
            geometry: new ol.geom.LineString([coordenadas, destino])
        });
        linha.setStyle(estiloLinha);
        features.push(linha);
        var ponto = new ol.Feature({
            geometry: new ol.geom.Point(destino),
            cameraOriginal: camera
        });
        ponto.setStyle(obterEstiloClusterCamera(1, cameraClusterFavorita(camera) ? 1 : 0));
        features.push(ponto);
    });
    fonteRadialCameras = new ol.source.Vector({
        features: features
    });
    camadaRadialCameras = new ol.layer.Vector({
        source: fonteRadialCameras
    });
    camadaRadialCameras.setZIndex(101);
    map.addLayer(camadaRadialCameras);
    return true;
}
var extrasCamerasInicializados = false;
var temporizadorPreviewCamera = null;
var cameraPreviewAtual = null;
var requisicaoPreviewCamera = null;
var cacheDescricaoExtrasCameras = {};
var camadaLocalizacaoCamera = null;
var listaSequenciaFavoritas = [];
var indiceSequenciaFavoritas = 0;
var sequenciaFavoritasAtiva = false;
var sequenciaFavoritasPausada = false;
var temporizadorSequenciaFavoritas = null;
var temporizadorImagemSequencia = null;
var inicioSequenciaFavoritas = 0;
var tempoPausadoSequenciaFavoritas = 0;
var requisicaoSequenciaFavoritas = null;
var versaoSequenciaFavoritas = 0;
var versaoCamerasProximas = 0;
var imagemSequenciaCarregando = false;
var urlImagemSequenciaFavoritas = '';
$(document).ready(function () {
    if (!verificarAcessoCadastro()) inicializarExtrasCameras();
});
function inicializarExtrasCameras() {
    if (extrasCamerasInicializados) return;
    if (typeof map === 'undefined' || !map) {
        setTimeout(inicializarExtrasCameras, 500);
        return;
    }
    extrasCamerasInicializados = true;
    $('#ferramentasExtrasCameras').css('display', 'flex');
    $('#ferramentasExtrasCameras,#painelCamerasProximas,#painelSequenciaFavoritas').on('click.extrasCameras mousedown.extrasCameras touchstart.extrasCameras dblclick.extrasCameras wheel.extrasCameras', function (e) {
        e.stopPropagation();
    });
    $('#btnCamerasProximas').on('click.extrasCameras', function () {
        if ($('#painelCamerasProximas').is(':visible')) {
            fecharCamerasProximas();
        } else {
            localizarCamerasProximas();
        }
    });
    $('#btnFecharCamerasProximas').on('click.extrasCameras', fecharCamerasProximas);
    $('#btnSequenciaFavoritas').on('click.extrasCameras', iniciarSequenciaFavoritas);
    $('#btnFecharSequenciaFavoritas').on('click.extrasCameras', fecharSequenciaFavoritas);
    $('#btnAnteriorSequencia').on('click.extrasCameras', function () {
        alterarCameraSequenciaFavoritas(-1);
    });
    $('#btnProximaSequencia').on('click.extrasCameras', function () {
        alterarCameraSequenciaFavoritas(1);
    });
    $('#btnPausarSequencia').on('click.extrasCameras', pausarSequenciaFavoritas);
    $('#intervaloSequenciaFavoritas').on('change.extrasCameras', function () {
        inicioSequenciaFavoritas = new Date().getTime();
        tempoPausadoSequenciaFavoritas = 0;
        $('#barraProgressoSequenciaFavoritas').css('width', '0%');
    });
    $(document).on('keydown.extrasCameras', function (e) {
        if (e.which === 27) {
            fecharPreviewFlutuanteCamera();
            fecharCamerasProximas();
            fecharSequenciaFavoritas();
        }
    });
    map.on('movestart', fecharPreviewFlutuanteCamera);
    map.on('click', fecharPreviewFlutuanteCamera);
    map.on('pointermove', verificarPreviewFlutuanteCamera);
    $(map.getViewport()).on('mouseleave.extrasCameras', fecharPreviewFlutuanteCamera);
    $(window).on('resize.extrasCameras', fecharPreviewFlutuanteCamera);
}
function consultarDescricaoExtraCamera(camera, callback, erro) {
    var idCamera = String(camera.get('idcam'));
    if (cacheDescricaoExtrasCameras[idCamera]) {
        callback(cacheDescricaoExtrasCameras[idCamera]);
        return null;
    }
    return $.ajax({
        url: Global.path + '/Gestao/Cameras/Camera/exibirNumero',
        type: 'POST',
        dataType: 'json',
        data: {args: [idCamera]},
        global: false,
        cache: false,
        success: function (data) {
            if (data && data.NUMERO) {
                cacheDescricaoExtrasCameras[idCamera] = data;
                callback(data);
            } else if (erro) {
                erro();
            }
        },
        error: function (xhr, status) {
            if (status !== 'abort' && erro) erro();
        }
    });
}
function obterUrlExtraCamera(data) {
    return String(data.NUMERO).replace(/\/$/, '') + '/' + new Date().getTime();
}
function verificarPreviewFlutuanteCamera(evt) {
    if (evt.dragging || sequenciaFavoritasAtiva || $(window).width() <= 767 || (window.matchMedia && window.matchMedia('(hover:none)').matches)) {
        fecharPreviewFlutuanteCamera();
        return;
    }
    if ($('#popoverCameraCentral:visible').length || $('#fundoTopCameras').is(':visible') || $('#listaClusterCameras').is(':visible')) {
        fecharPreviewFlutuanteCamera();
        return;
    }
    var camera = map.forEachFeatureAtPixel(evt.pixel, function (feature, layer) {
        if (typeof camadaRadialCameras !== 'undefined' && layer === camadaRadialCameras && feature.get('cameraOriginal')) {
            return feature.get('cameraOriginal');
        }
        if (layer !== vectorLayer) return null;
        var cameras = feature.get('features') || [feature];
        return cameras.length === 1 ? cameras[0] : null;
    });
    if (!camera) {
        fecharPreviewFlutuanteCamera();
        return;
    }
    if (cameraPreviewAtual === camera) return;
    fecharPreviewFlutuanteCamera();
    cameraPreviewAtual = camera;
    var pixel = evt.pixel.slice();
    temporizadorPreviewCamera = setTimeout(function () {
        if (cameraPreviewAtual === camera) mostrarPreviewFlutuanteCamera(camera, pixel);
    }, 600);
}
function mostrarPreviewFlutuanteCamera(camera, pixel) {
    requisicaoPreviewCamera = consultarDescricaoExtraCamera(camera, function (data) {
        if (cameraPreviewAtual !== camera) return;
        var $preview = $('#previewFlutuanteCamera');
        var $imagem = $('#imgPreviewFlutuanteCamera');
        var tamanho = map.getSize();
        var mapaRect = map.getTargetElement().getBoundingClientRect();
        var paiRect = $preview.parent()[0].getBoundingClientRect();
        var x = pixel[0] + 20;
        var y = pixel[1] - 170;
        if (x + 240 > tamanho[0]) x = pixel[0] - 250;
        if (y < 5) y = pixel[1] + 20;
        x = Math.max(5, Math.min(x, tamanho[0] - 235));
        y = Math.max(5, Math.min(y, tamanho[1] - 175));
        $('#descricaoPreviewFlutuanteCamera').text(data.DESCRICAO || 'Câmera ' + camera.get('idcam'));
        $imagem.off('.previewExtra').on('error.previewExtra', function () {
            $(this).off('error.previewExtra').attr('src', Global.path + '/css/img/erro_camera.png');
        });
        $imagem.attr('src', obterUrlExtraCamera(data));
        $preview.css({
            left: x + mapaRect.left - paiRect.left,
            top: y + mapaRect.top - paiRect.top
        }).show();
    });
}
function fecharPreviewFlutuanteCamera() {
    clearTimeout(temporizadorPreviewCamera);
    temporizadorPreviewCamera = null;
    cameraPreviewAtual = null;
    if (requisicaoPreviewCamera && requisicaoPreviewCamera.readyState !== 4) {
        requisicaoPreviewCamera.abort();
    }
    requisicaoPreviewCamera = null;
    $('#previewFlutuanteCamera').hide();
    $('#imgPreviewFlutuanteCamera').removeAttr('src');
}
function localizarCamerasProximas() {
    fecharPreviewFlutuanteCamera();
    fecharSequenciaFavoritas();
    fecharPopupCamera();
    fecharListaClusterCameras();
    if (typeof fecharRadialCameras === 'function') fecharRadialCameras();
    var versao = ++versaoCamerasProximas;
    $('#btnCamerasProximas').addClass('ativo');
    $('#painelCamerasProximas').show();
    $('#listaCamerasProximas').html('<div class="mensagem-extra-cameras"><span class="fa fa-spinner fa-spin"></span>&nbsp;Obtendo localização...</div>');
    if (!navigator.geolocation) {
        $('#listaCamerasProximas').html('<div class="mensagem-extra-cameras">Localização não disponível neste navegador.</div>');
        return;
    }
    navigator.geolocation.getCurrentPosition(function (posicao) {
        if (versao !== versaoCamerasProximas) return;
        var longitude = posicao.coords.longitude;
        var latitude = posicao.coords.latitude;
        var coordenadas = ol.proj.transform([longitude, latitude], 'EPSG:4326', map.getView().getProjection());
        mostrarLocalizacaoCameras(coordenadas);
        listarCamerasProximas(longitude, latitude, versao);
        map.getView().animate({
            center: coordenadas,
            zoom: 16,
            duration: 500
        });
    }, function (erro) {
        if (versao !== versaoCamerasProximas) return;
        var mensagem = 'Não foi possível obter sua localização.';
        if (erro.code === 1) mensagem = 'Permissão de localização não concedida.';
        if (erro.code === 2) mensagem = 'Localização indisponível.';
        if (erro.code === 3) mensagem = 'Tempo limite para obter a localização.';
        $('#listaCamerasProximas').empty().append($('<div>').addClass('mensagem-extra-cameras').text(mensagem));
    }, {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 30000
    });
}
function listarCamerasProximas(longitude, latitude, versao) {
    var $lista = $('#listaCamerasProximas').empty();
    var $resumo = $('#resumoBuscaCamerasProximas');
    var limite = 5;
    var simultaneas = 6;
    var proximoIndice = 0;
    var consultasAtivas = 0;
    var encontradas = [];
    var resultados = [];
    var buscaFinalizada = false;
    var agendado = false;
    var temporizadorBusca = null;
    $resumo.show().text('Buscando câmeras on-line...');
    if (!todasCamerasCluster.length) {
        $resumo.hide();
        $lista.html('<div class="mensagem-extra-cameras">Nenhuma câmera disponível.</div>');
        return;
    }
    var cameras = todasCamerasCluster.map(function (camera) {
        var coordenadas = ol.proj.transform(camera.getGeometry().getCoordinates(), map.getView().getProjection(), 'EPSG:4326');
        return {
            camera: camera,
            distancia: calcularDistanciaExtraCamera(longitude, latitude, coordenadas[0], coordenadas[1])
        };
    });
    cameras.sort(function (a, b) {
        return a.distancia - b.distancia;
    });
    $lista.html('<div class="mensagem-extra-cameras"><span class="fa fa-spinner fa-spin"></span>&nbsp;Buscando câmeras próximas...</div>');
    function buscaValida() {
        return !buscaFinalizada && versao === versaoCamerasProximas;
    }
    function atualizarLista() {
        if (!buscaValida()) return;
        encontradas.sort(function (a, b) {
            return a.distancia - b.distancia;
        });
        encontradas = encontradas.slice(0, limite);
        if (encontradas.length) {
            $lista.empty();
            encontradas.forEach(function (registro) {
                montarLinhaCameraProximaOnline(registro);
            });
        }
        $resumo.text(encontradas.length + ' de ' + limite + ' câmeras on-line encontradas.');
    }
    function finalizarBusca(tempoEsgotado) {
        if (!buscaValida()) return;
        atualizarLista();
        buscaFinalizada = true;
        clearTimeout(temporizadorBusca);
        cancelarConsultasCamerasProximas();
        if (!encontradas.length) {
            $lista.html('<div class="mensagem-extra-cameras">Nenhuma câmera on-line encontrada no período de busca.</div>');
        }
        if (tempoEsgotado && encontradas.length < limite) {
            $resumo.text(encontradas.length + ' câmeras encontradas · Tempo limite atingido.');
        } else {
            $resumo.text(encontradas.length + ' câmeras on-line mais próximas.');
        }
    }
    function verificarConclusao() {
        if (!buscaValida()) return true;
        if (encontradas.length >= limite) {
            var quintaDistancia = encontradas[limite - 1].distancia;
            var pendenteMaisProxima = false;
            for (var i = 0; i < proximoIndice; i++) {
                if (resultados[i] === undefined && cameras[i].distancia < quintaDistancia) {
                    pendenteMaisProxima = true;
                    break;
                }
            }
            if (!pendenteMaisProxima) {
                finalizarBusca(false);
                return true;
            }
        }
        if (proximoIndice >= cameras.length && consultasAtivas === 0) {
            finalizarBusca(false);
            return true;
        }
        return false;
    }
    function agendarConsultas() {
        if (agendado || !buscaValida()) return;
        agendado = true;
        setTimeout(function () {
            agendado = false;
            executarConsultas();
        }, 0);
    }
    function consultarCamera(indice) {
        var registro = cameras[indice];
        consultasAtivas++;
        verificarDisponibilidadeCameraProxima(registro.camera, versao, function (resultado) {
            if (!buscaValida()) return;
            consultasAtivas--;
            resultados[indice] = resultado;
            if (resultado.disponivel && resultado.confirmada) {
                registro.data = resultado.data;
                encontradas.push(registro);
                atualizarLista();
            }
            if (!verificarConclusao()) agendarConsultas();
        });
    }
    function executarConsultas() {
        if (!buscaValida() || verificarConclusao()) return;
        while (buscaValida() && consultasAtivas < simultaneas && proximoIndice < cameras.length && encontradas.length < limite) {
            consultarCamera(proximoIndice++);
        }
    }
    temporizadorBusca = setTimeout(function () {
        finalizarBusca(true);
    }, 15000);
    executarConsultas();
}
function mostrarLocalizacaoCameras(coordenadas) {
    if (camadaLocalizacaoCamera) map.removeLayer(camadaLocalizacaoCamera);
    var ponto = new ol.Feature({
        geometry: new ol.geom.Point(coordenadas)
    });
    camadaLocalizacaoCamera = new ol.layer.Vector({
        source: new ol.source.Vector({
            features: [ponto]
        }),
        style: [
            new ol.style.Style({
                image: new ol.style.Circle({
                    radius: 20,
                    fill: new ol.style.Fill({color: 'rgba(25,118,210,0.18)'}),
                    stroke: new ol.style.Stroke({color: '#1976d2', width: 1})
                })
            }),
            new ol.style.Style({
                image: new ol.style.Circle({
                    radius: 8,
                    fill: new ol.style.Fill({color: '#1976d2'}),
                    stroke: new ol.style.Stroke({color: '#ffffff', width: 3})
                })
            })
        ]
    });
    camadaLocalizacaoCamera.setZIndex(99);
    map.addLayer(camadaLocalizacaoCamera);
}
function calcularDistanciaExtraCamera(lon1, lat1, lon2, lat2) {
    var rad = Math.PI / 180;
    var dLat = (lat2 - lat1) * rad;
    var dLon = (lon2 - lon1) * rad;
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    a = Math.max(0, Math.min(1, a));
    return 6371008.8 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
function formatarDistanciaExtraCamera(distancia) {
    if (distancia < 1000) return Math.round(distancia) + ' m';
    return (distancia / 1000).toFixed(2).replace('.', ',') + ' km';
}

function fecharCamerasProximas() {
    versaoCamerasProximas++;
    $('#painelCamerasProximas').hide();
    $('#btnCamerasProximas').removeClass('ativo');
    if (camadaLocalizacaoCamera) {
        map.removeLayer(camadaLocalizacaoCamera);
        camadaLocalizacaoCamera = null;
    }
}
function iniciarSequenciaFavoritas() {
    if (sequenciaFavoritasAtiva) {
        fecharSequenciaFavoritas();
        return;
    }
    if (typeof todasCamerasCluster === 'undefined') return;
    listaSequenciaFavoritas = todasCamerasCluster.filter(function (camera) {
        return cameraClusterFavorita(camera);
    });
    if (!listaSequenciaFavoritas.length) {
        mostrarMensagem('Aviso', 'Você ainda não possui câmeras favoritas.');
        return;
    }
    fecharPreviewFlutuanteCamera();
    fecharCamerasProximas();
    fecharPopupCamera();
    fecharListaClusterCameras();
    if (typeof fecharRadialCameras === 'function') fecharRadialCameras();
    $('#fundoTopCameras').hide();
    marcarBotaoInterfacePublica('cameras');
    sequenciaFavoritasAtiva = true;
    sequenciaFavoritasPausada = false;
    indiceSequenciaFavoritas = 0;
    $('#btnSequenciaFavoritas').addClass('ativo');
    $('#btnPausarSequencia .fa').removeClass('fa-play').addClass('fa-pause');
    $('#painelSequenciaFavoritas').show();
    mostrarCameraSequenciaFavoritas();
    clearInterval(temporizadorSequenciaFavoritas);
    clearInterval(temporizadorImagemSequencia);
    temporizadorSequenciaFavoritas = setInterval(atualizarProgressoSequenciaFavoritas, 200);
    temporizadorImagemSequencia = setInterval(atualizarImagemSequenciaFavoritas, 1000);
}
function mostrarCameraSequenciaFavoritas() {
    if (!sequenciaFavoritasAtiva || !listaSequenciaFavoritas.length) return;
    var versao = ++versaoSequenciaFavoritas;
    if (requisicaoSequenciaFavoritas && requisicaoSequenciaFavoritas.readyState !== 4) {
        requisicaoSequenciaFavoritas.abort();
    }
    urlImagemSequenciaFavoritas = '';
    imagemSequenciaCarregando = false;
    var camera = listaSequenciaFavoritas[indiceSequenciaFavoritas];
    inicioSequenciaFavoritas = new Date().getTime();
    tempoPausadoSequenciaFavoritas = 0;
    $('#barraProgressoSequenciaFavoritas').css('width', '0%');
    $('#contadorSequenciaFavoritas').text((indiceSequenciaFavoritas + 1) + '/' + listaSequenciaFavoritas.length);
    $('#descricaoSequenciaFavoritas').text('Carregando câmera...');
    $('#imgSequenciaFavoritas').attr('src', Global.path + '/css/img/erro_camera.png');
    requisicaoSequenciaFavoritas = consultarDescricaoExtraCamera(camera, function (data) {
        if (!sequenciaFavoritasAtiva || versao !== versaoSequenciaFavoritas) return;
        urlImagemSequenciaFavoritas = String(data.NUMERO).replace(/\/$/, '');
        $('#descricaoSequenciaFavoritas').text(data.DESCRICAO || 'Câmera ' + camera.get('idcam'));
        atualizarImagemSequenciaFavoritas();
    }, function () {
        if (versao !== versaoSequenciaFavoritas) return;
        $('#descricaoSequenciaFavoritas').text('Câmera indisponível');
    });
}
function atualizarImagemSequenciaFavoritas() {
    if (!sequenciaFavoritasAtiva || imagemSequenciaCarregando || !urlImagemSequenciaFavoritas) return;
    imagemSequenciaCarregando = true;
    var versao = versaoSequenciaFavoritas;
    var imagem = new Image();
    var url = urlImagemSequenciaFavoritas + '/' + new Date().getTime();
    imagem.onload = function () {
        if (versao !== versaoSequenciaFavoritas || !sequenciaFavoritasAtiva) return;
        $('#imgSequenciaFavoritas').attr('src', url);
        imagemSequenciaCarregando = false;
    };
    imagem.onerror = function () {
        if (versao !== versaoSequenciaFavoritas || !sequenciaFavoritasAtiva) return;
        $('#imgSequenciaFavoritas').attr('src', Global.path + '/css/img/erro_camera.png');
        imagemSequenciaCarregando = false;
    };
    imagem.src = url;
}
function alterarCameraSequenciaFavoritas(direcao) {
    if (!sequenciaFavoritasAtiva || !listaSequenciaFavoritas.length) return;
    indiceSequenciaFavoritas = (indiceSequenciaFavoritas + direcao + listaSequenciaFavoritas.length) % listaSequenciaFavoritas.length;
    mostrarCameraSequenciaFavoritas();
}
function atualizarProgressoSequenciaFavoritas() {
    if (!sequenciaFavoritasAtiva || sequenciaFavoritasPausada) return;
    var intervalo = (parseInt($('#intervaloSequenciaFavoritas').val(), 10) || 10) * 1000;
    var decorrido = new Date().getTime() - inicioSequenciaFavoritas;
    var percentual = Math.min(100, decorrido / intervalo * 100);
    $('#barraProgressoSequenciaFavoritas').css('width', percentual + '%');
    if (decorrido >= intervalo) alterarCameraSequenciaFavoritas(1);
}
function pausarSequenciaFavoritas() {
    if (!sequenciaFavoritasAtiva) return;
    if (sequenciaFavoritasPausada) {
        sequenciaFavoritasPausada = false;
        inicioSequenciaFavoritas = new Date().getTime() - tempoPausadoSequenciaFavoritas;
        $('#btnPausarSequencia').attr('title', 'Pausar').find('.fa').removeClass('fa-play').addClass('fa-pause');
    } else {
        sequenciaFavoritasPausada = true;
        tempoPausadoSequenciaFavoritas = new Date().getTime() - inicioSequenciaFavoritas;
        $('#btnPausarSequencia').attr('title', 'Continuar').find('.fa').removeClass('fa-pause').addClass('fa-play');
    }
}
function fecharSequenciaFavoritas() {
    sequenciaFavoritasAtiva = false;
    sequenciaFavoritasPausada = false;
    versaoSequenciaFavoritas++;
    clearInterval(temporizadorSequenciaFavoritas);
    clearInterval(temporizadorImagemSequencia);
    temporizadorSequenciaFavoritas = null;
    temporizadorImagemSequencia = null;
    if (requisicaoSequenciaFavoritas && requisicaoSequenciaFavoritas.readyState !== 4) {
        requisicaoSequenciaFavoritas.abort();
    }
    requisicaoSequenciaFavoritas = null;
    imagemSequenciaCarregando = false;
    urlImagemSequenciaFavoritas = '';
    $('#painelSequenciaFavoritas').hide();
    $('#btnSequenciaFavoritas').removeClass('ativo');
    $('#imgSequenciaFavoritas').removeAttr('src');
    $('#barraProgressoSequenciaFavoritas').css('width', '0%');
}
var interacaoLocalizacaoCamera = null;
var featureLocalizacaoCamera = null;
var featurePrecisaoCamera = null;
var precisaoLocalizacaoCamera = 0;
var localizacaoManualCamera = false;
var requisicoesCamerasProximas = [];
var cacheDisponibilidadeCamera = {};
var quantidadeCamerasProximas = 5;
var validadeCacheDisponibilidadeCamera = 15000;
var limiteIdadeImagemCamera = 120000;
var limiteTempoImagemCamera = 6000;
var quantidadeConsultasSimultaneasCamera = 4;
$(document).ready(function () {
    if (!verificarAcessoCadastro()) {
        $('#btnAtualizarLocalizacaoCamera').off('click.localizacaoCamera').on('click.localizacaoCamera', function (e) {
            e.preventDefault();
            e.stopPropagation();
            localizarCamerasProximas();
        });
    }
});
function cancelarConsultasCamerasProximas() {
    var requisicoes = requisicoesCamerasProximas.slice();
    requisicoesCamerasProximas = [];
    requisicoes.forEach(function (requisicao) {
        if (requisicao && requisicao.readyState !== 4) {
            requisicao.abort();
        }
    });
}
function registrarConsultaCameraProxima(requisicao) {
    if (!requisicao) return;
    requisicoesCamerasProximas.push(requisicao);
    requisicao.always(function () {
        var indice = requisicoesCamerasProximas.indexOf(requisicao);
        if (indice !== -1) requisicoesCamerasProximas.splice(indice, 1);
    });
}
function localizarCamerasProximas() {
    fecharPreviewFlutuanteCamera();
    fecharSequenciaFavoritas();
    fecharPopupCamera();
    fecharListaClusterCameras();
    if (typeof fecharRadialCameras === 'function') fecharRadialCameras();
    var versao = ++versaoCamerasProximas;
    cancelarConsultasCamerasProximas();
    removerLocalizacaoCameras();
    localizacaoManualCamera = false;
    precisaoLocalizacaoCamera = 0;
    $('#btnCamerasProximas').addClass('ativo');
    $('#painelCamerasProximas').show();
    $('#informacoesPrecisaoCamera').hide();
    $('#resumoBuscaCamerasProximas').hide();
    $('#btnAtualizarLocalizacaoCamera .fa').addClass('fa-spin');
    $('#listaCamerasProximas').html('<div class="mensagem-extra-cameras"><span class="fa fa-spinner fa-spin"></span>&nbsp;Obtendo localização...</div>');
    if (!navigator.geolocation) {
        $('#btnAtualizarLocalizacaoCamera .fa').removeClass('fa-spin');
        iniciarLocalizacaoManualCamera('Localização não disponível neste navegador.', versao);
        return;
    }
    navigator.geolocation.getCurrentPosition(function (posicao) {
        if (versao !== versaoCamerasProximas) return;
        $('#btnAtualizarLocalizacaoCamera .fa').removeClass('fa-spin');
        var longitude = posicao.coords.longitude;
        var latitude = posicao.coords.latitude;
        precisaoLocalizacaoCamera = Number(posicao.coords.accuracy);
        if (!isFinite(precisaoLocalizacaoCamera)) precisaoLocalizacaoCamera = 0;
        var coordenadas = ol.proj.transform([longitude, latitude], 'EPSG:4326', map.getView().getProjection());
        mostrarLocalizacaoCameras(coordenadas, precisaoLocalizacaoCamera);
        atualizarIndicadorPrecisaoCamera(precisaoLocalizacaoCamera, false);
        listarCamerasProximas(longitude, latitude, versao);
        map.getView().animate({
            center: coordenadas,
            zoom: obterZoomPrecisaoCamera(precisaoLocalizacaoCamera),
            duration: 500
        });
    }, function (erro) {
        if (versao !== versaoCamerasProximas) return;
        $('#btnAtualizarLocalizacaoCamera .fa').removeClass('fa-spin');
        var mensagem = 'Não foi possível obter sua localização.';
        if (erro.code === 1) mensagem = 'Permissão de localização não concedida.';
        if (erro.code === 2) mensagem = 'Localização indisponível.';
        if (erro.code === 3) mensagem = 'Tempo limite para obter a localização.';
        iniciarLocalizacaoManualCamera(mensagem, versao);
    }, {
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 0
    });
}
function obterZoomPrecisaoCamera(precisao) {
    if (precisao <= 50) return 17;
    if (precisao <= 200) return 16;
    if (precisao <= 500) return 15;
    if (precisao <= 1500) return 14;
    if (precisao <= 4000) return 13;
    return 12;
}
function atualizarIndicadorPrecisaoCamera(precisao, manual) {
    var $status = $('#statusPrecisaoCamera');
    var $icone = $('#iconePrecisaoCamera');
    var texto = '';
    var classe = '';
    var icone = '';
    $status.removeClass('precisao-excelente precisao-boa precisao-moderada precisao-baixa precisao-manual');
    $icone.removeClass('fa-check-circle fa-crosshairs fa-exclamation-triangle fa-map-marker');
    if (manual) {
        texto = 'Localização definida manualmente';
        classe = 'precisao-manual';
        icone = 'fa-map-marker';
        $('#margemPrecisaoCamera').text('Busca baseada no ponto escolhido no mapa.');
    } else {
        if (precisao <= 0) {
            texto = 'Precisão não informada';
            classe = 'precisao-moderada';
            icone = 'fa-exclamation-triangle';
        } else if (precisao <= 30) {
            texto = 'Localização de excelente precisão';
            classe = 'precisao-excelente';
            icone = 'fa-check-circle';
        } else if (precisao <= 100) {
            texto = 'Localização de boa precisão';
            classe = 'precisao-boa';
            icone = 'fa-crosshairs';
        } else if (precisao <= 500) {
            texto = 'Localização de precisão moderada';
            classe = 'precisao-moderada';
            icone = 'fa-exclamation-triangle';
        } else {
            texto = 'Localização de baixa precisão';
            classe = 'precisao-baixa';
            icone = 'fa-exclamation-triangle';
        }
        $('#margemPrecisaoCamera').text(precisao > 0 ? 'Margem de incerteza: ' + formatarDistanciaExtraCamera(precisao) : 'O navegador não informou a margem de incerteza.');
    }
    $status.addClass(classe);
    $icone.addClass(icone);
    $('#textoPrecisaoCamera').text(texto);
    $('#informacoesPrecisaoCamera').show();
}
function iniciarLocalizacaoManualCamera(mensagem, versao) {
    if (versao !== versaoCamerasProximas) return;
    var coordenadas = map.getView().getCenter().slice();
    localizacaoManualCamera = true;
    precisaoLocalizacaoCamera = 0;
    mostrarLocalizacaoCameras(coordenadas, 0);
    atualizarIndicadorPrecisaoCamera(0, true);
    $('#margemPrecisaoCamera').text(mensagem);
    var lonlat = ol.proj.transform(coordenadas, map.getView().getProjection(), 'EPSG:4326');
    listarCamerasProximas(lonlat[0], lonlat[1], versao);
}
function calcularRaioPrecisaoCamera(coordenadas, precisao) {
    if (!precisao || precisao <= 0) return 0;
    var projecao = map.getView().getProjection();
    var lonlat = ol.proj.transform(coordenadas, projecao, 'EPSG:4326');
    var latitude = lonlat[1] * Math.PI / 180;
    if (projecao.getCode() === 'EPSG:3857') {
        return precisao / Math.max(0.01, Math.cos(latitude));
    }
    var metrosPorUnidade = projecao.getMetersPerUnit();
    return precisao / (metrosPorUnidade || 1);
}
function mostrarLocalizacaoCameras(coordenadas, precisao) {
    removerLocalizacaoCameras();
    precisao = Number(precisao) || 0;
    featureLocalizacaoCamera = new ol.Feature({
        geometry: new ol.geom.Point(coordenadas),
        tipoLocalizacao: 'marcador'
    });
    featureLocalizacaoCamera.setStyle([
        new ol.style.Style({
            image: new ol.style.Circle({
                radius: 18,
                fill: new ol.style.Fill({
                    color: 'rgba(25,118,210,0.20)'
                }),
                stroke: new ol.style.Stroke({
                    color: 'rgba(25,118,210,0.45)',
                    width: 1
                })
            }),
            zIndex: 10
        }),
        new ol.style.Style({
            image: new ol.style.Circle({
                radius: 9,
                fill: new ol.style.Fill({
                    color: '#1976D2'
                }),
                stroke: new ol.style.Stroke({
                    color: '#FFFFFF',
                    width: 3
                })
            }),
            zIndex: 11
        })
    ]);
    featurePrecisaoCamera = new ol.Feature({
        geometry: new ol.geom.Circle(coordenadas, calcularRaioPrecisaoCamera(coordenadas, precisao)),
        tipoLocalizacao: 'precisao'
    });
    featurePrecisaoCamera.setStyle(new ol.style.Style({
        fill: new ol.style.Fill({
            color: 'rgba(25,118,210,0.10)'
        }),
        stroke: new ol.style.Stroke({
            color: 'rgba(25,118,210,0.65)',
            width: 2,
            lineDash: [7, 5]
        }),
        zIndex: 1
    }));
    var features = [featureLocalizacaoCamera];
    if (precisao > 0) features.unshift(featurePrecisaoCamera);
    camadaLocalizacaoCamera = new ol.layer.Vector({
        source: new ol.source.Vector({
            features: features
        })
    });
    camadaLocalizacaoCamera.setZIndex(105);
    map.addLayer(camadaLocalizacaoCamera);
    interacaoLocalizacaoCamera = new ol.interaction.Translate({
    features: new ol.Collection([featureLocalizacaoCamera]),
    layers: [camadaLocalizacaoCamera]
});
    map.addInteraction(interacaoLocalizacaoCamera);
    interacaoLocalizacaoCamera.on('translatestart', function () {
        versaoCamerasProximas++;
        cancelarConsultasCamerasProximas();
        fecharPreviewFlutuanteCamera();
        localizacaoManualCamera = true;
        precisaoLocalizacaoCamera = 0;
        var fonte = camadaLocalizacaoCamera.getSource();
        if (featurePrecisaoCamera && fonte.getFeatures().indexOf(featurePrecisaoCamera) !== -1) {
            fonte.removeFeature(featurePrecisaoCamera);
        }
        $(map.getTargetElement()).addClass('camera-localizacao-arrastando');
        atualizarIndicadorPrecisaoCamera(0, true);
        $('#resumoBuscaCamerasProximas').hide();
        $('#listaCamerasProximas').html('<div class="mensagem-extra-cameras">Solte o marcador para atualizar as câmeras próximas.</div>');
    });
    interacaoLocalizacaoCamera.on('translateend', function () {
        $(map.getTargetElement()).removeClass('camera-localizacao-arrastando');
        var coordenadasAtuais = featureLocalizacaoCamera.getGeometry().getCoordinates();
        var lonlat = ol.proj.transform(coordenadasAtuais, map.getView().getProjection(), 'EPSG:4326');
        var versao = ++versaoCamerasProximas;
        cancelarConsultasCamerasProximas();
        atualizarIndicadorPrecisaoCamera(0, true);
        listarCamerasProximas(lonlat[0], lonlat[1], versao);
    });
    map.on('pointermove', atualizarCursorLocalizacaoCamera);
}
function atualizarCursorLocalizacaoCamera(evt) {
    if (!camadaLocalizacaoCamera || evt.dragging) return;
    var encontrou = map.forEachFeatureAtPixel(evt.pixel, function (feature, layer) {
        return layer === camadaLocalizacaoCamera && feature === featureLocalizacaoCamera;
    });
    $(map.getTargetElement()).toggleClass('camera-localizacao-arrastavel', !!encontrou);
}
function removerLocalizacaoCameras() {
    map.un('pointermove', atualizarCursorLocalizacaoCamera);
    if (interacaoLocalizacaoCamera) {
        map.removeInteraction(interacaoLocalizacaoCamera);
        interacaoLocalizacaoCamera = null;
    }
    if (camadaLocalizacaoCamera) {
        map.removeLayer(camadaLocalizacaoCamera);
        camadaLocalizacaoCamera = null;
    }
    featureLocalizacaoCamera = null;
    featurePrecisaoCamera = null;
    $(map.getTargetElement()).removeClass('camera-localizacao-arrastavel camera-localizacao-arrastando');
}
function verificarImagemCameraProxima(url, callback) {
    var imagem = new Image();
    var concluido = false;
    var temporizador = null;
    function finalizar(disponivel) {
        if (concluido) return;
        concluido = true;
        clearTimeout(temporizador);
        imagem.onload = null;
        imagem.onerror = null;
        callback(disponivel);
    }
    imagem.onload = function () {
        finalizar(imagem.naturalWidth > 0 && imagem.naturalHeight > 0);
    };
    imagem.onerror = function () {
        finalizar(false);
    };
    temporizador = setTimeout(function () {
        finalizar(false);
    }, limiteTempoImagemCamera);
    imagem.src = url;
}
function obterDataImagemCamera(xhr) {
    var data = xhr.getResponseHeader('X-Image-Timestamp') || xhr.getResponseHeader('X-Image-Last-Modified') || xhr.getResponseHeader('Last-Modified');
    if (!data) return null;
    if (/^\d{10}$/.test(data)) return Number(data) * 1000;
    if (/^\d{13}$/.test(data)) return Number(data);
    var timestamp = Date.parse(data);
    return isFinite(timestamp) ? timestamp : null;
}
function verificarDisponibilidadeCameraProxima(camera, versao, callback) {
    var idCamera = String(camera.get('idcam'));
    var cache = cacheDisponibilidadeCamera[idCamera];
    var agora = new Date().getTime();
    var concluido = false;
    var requisicao = null;
    var imagem = null;
    var temporizador = null;
    if (cache && agora - cache.consulta < 30000) {
        callback(cache);
        return;
    }
    function finalizar(disponivel, data) {
        if (concluido) return;
        concluido = true;
        clearTimeout(temporizador);
        if (imagem) {
            imagem.onload = null;
            imagem.onerror = null;
        }
        if (versao !== versaoCamerasProximas) return;
        var resultado = {
            disponivel: disponivel,
            confirmada: disponivel,
            data: data,
            consulta: new Date().getTime()
        };
        cacheDisponibilidadeCamera[idCamera] = resultado;
        callback(resultado);
    }
    function consultarImagem(data) {
        if (concluido || versao !== versaoCamerasProximas) return;
        imagem = new Image();
        imagem.onload = function () {
            finalizar(imagem.naturalWidth > 0 && imagem.naturalHeight > 0, data);
        };
        imagem.onerror = function () {
            finalizar(false, data);
        };
        imagem.src = obterUrlExtraCamera(data);
    }
    temporizador = setTimeout(function () {
        finalizar(false, null);
        if (requisicao && requisicao.readyState !== 4) requisicao.abort();
    }, 5000);
    if (cacheDescricaoExtrasCameras[idCamera]) {
        consultarImagem(cacheDescricaoExtrasCameras[idCamera]);
        return;
    }
    requisicao = $.ajax({
        url: Global.path + '/Gestao/Cameras/Camera/exibirNumero',
        type: 'POST',
        dataType: 'json',
        data: {args: [idCamera]},
        global: false,
        cache: false,
        timeout: 2500,
        success: function (data) {
            if (concluido || versao !== versaoCamerasProximas) return;
            if (data && data.NUMERO) {
                cacheDescricaoExtrasCameras[idCamera] = data;
                consultarImagem(data);
            } else {
                finalizar(false, null);
            }
        },
        error: function () {
            finalizar(false, null);
        }
    });
    registrarConsultaCameraProxima(requisicao);
}

function montarLinhaCameraProximaOnline(registro) {
    var camera = registro.camera;
    var data = registro.data;
    var $linha = $('<button>').attr('type', 'button').addClass('camera-proxima-linha');
    var $icone = $('<span>').addClass('camera-proxima-icone fa fa-video-camera');
    var $informacoes = $('<span>').addClass('camera-proxima-informacoes');
    var $descricao = $('<span>').addClass('camera-proxima-descricao').text(data && data.DESCRICAO ? data.DESCRICAO : 'Câmera ' + camera.get('idcam'));
    var $status = $('<span>').addClass('camera-proxima-online');
    $status.append($('<span>').addClass('fa fa-circle')).append(document.createTextNode('ON-LINE'));
    var $distancia = $('<span>').addClass('camera-proxima-distancia').text(formatarDistanciaExtraCamera(registro.distancia));
    $informacoes.append($descricao).append($status);
    $linha.toggleClass('favorita', cameraClusterFavorita(camera));
    $linha.append($icone).append($informacoes).append($distancia);
    $linha.on('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var coordenadas = camera.getGeometry().getCoordinates();
        fecharCamerasProximas();
        exibirMapaPublico();
        map.getView().animate({
            center: coordenadas,
            zoom: 18,
            duration: 350
        }, function (concluido) {
            if (concluido) abrirCameraMapa(camera.get('idcam'), coordenadas);
        });
    });
    $('#listaCamerasProximas').append($linha);
}
function fecharCamerasProximas() {
    versaoCamerasProximas++;
    cancelarConsultasCamerasProximas();
    $('#painelCamerasProximas').hide();
    $('#informacoesPrecisaoCamera').hide();
    $('#resumoBuscaCamerasProximas').hide();
    $('#btnCamerasProximas').removeClass('ativo');
    $('#btnAtualizarLocalizacaoCamera .fa').removeClass('fa-spin');
    removerLocalizacaoCameras();
}